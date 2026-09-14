import ApiService from './ApiService';
import Core from '../Core';

const STORAGE_KEYS = {
  accessToken: 'e-auth-access-token',
  refreshToken: 'e-auth-refresh-token',
  expiresAt: 'e-auth-expires-at',
};

// Renova o access token um pouco ANTES do vencimento de verdade (não no
// instante exato) — dá folga pro refresh terminar antes que uma requisição
// em andamento chegue ao servidor já vencida, por atraso de rede ou
// diferença de relógio entre cliente/servidor.
const EXPIRY_BUFFER_MS = 5000;

function readStoredToken(key) {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(key) || null;
}

/**
 * AuthService — login/logout/recuperação de senha e renovação de sessão
 * contra `POST /api/auth/*` (login, refresh, logout, recover-password,
 * reset-password). Estende `ApiService` só pra reaproveitar a fábrica de
 * axios (`HttpRequest`, ver lá o interceptor de autenticação que consome
 * este mesmo serviço) — não é uma tela de CRUD, então não estende
 * `CrudService`.
 *
 * Diferente de `ApiService`/`CrudService` (bases pensadas pra cada app
 * hospedeira estender por recurso, ex. `class ProductService extends
 * CrudService`), `AuthService` é concreto e pensado pra ter **uma única
 * instância**, já criada pela própria lib em `Core.init(...)` e acessível
 * via `Core.auth` — as telas de login/recuperação de senha (`src/views/
 * auth/`) chamam `Core.auth.login(...)` etc. diretamente, sem precisar que
 * a app hospedeira crie/injete nada.
 *
 * Guarda `accessToken`/`refreshToken`/o instante de vencimento (calculado a
 * partir do `expiresIn`, em segundos, que o backend devolve — não há
 * necessidade de decodificar o JWT no cliente só pra saber isso) no
 * `localStorage`, restaurado na construção (mesmo padrão de
 * `useTheme`/`getStoredTheme`) — assim uma sessão sobrevive a um F5.
 *
 * `mustRefreshToken()`/`refreshToken()` são os dois métodos que o
 * interceptor de `HttpRequest.js` chama pra manter a sessão viva sozinha
 * (renovando o access token perto do vencimento, antes de qualquer
 * requisição comum) — servem tanto pra isso quanto pra qualquer chamada
 * manual, se precisar. Uma falha em `refreshToken()` (refresh token também
 * vencido/inválido/já usado — o backend rotaciona a cada uso) já limpa a
 * sessão local e redireciona pro login sozinha, sem precisar de mais nada
 * de quem chamou.
 *
 * @example
 * await Core.auth.login('user@example.com', 'senha123');
 * // ...
 * await Core.auth.logout();
 */
export default class AuthService extends ApiService {
  _accessToken = readStoredToken(STORAGE_KEYS.accessToken);
  _refreshTokenValue = readStoredToken(STORAGE_KEYS.refreshToken);
  _expiresAt = Number(readStoredToken(STORAGE_KEYS.expiresAt)) || 0;
  _refreshPromise = null;

  config() {
    return {
      baseURL: `${Core.baseURL}/api`,
      resource: 'auth',
    };
  }

  /** Access token vigente, ou `null` se não houver sessão. */
  get accessToken() {
    return this._accessToken;
  }

  /** `true` se há um access token guardado (não necessariamente ainda válido — ver `mustRefreshToken()`). */
  get isAuthenticated() {
    return !!this._accessToken;
  }

  _storeTokens({ accessToken, refreshToken, expiresIn }) {
    this._accessToken = accessToken;
    this._refreshTokenValue = refreshToken;
    this._expiresAt = Date.now() + expiresIn * 1000;

    if (typeof window === 'undefined') return;
    window.localStorage.setItem(STORAGE_KEYS.accessToken, accessToken);
    window.localStorage.setItem(STORAGE_KEYS.refreshToken, refreshToken);
    window.localStorage.setItem(STORAGE_KEYS.expiresAt, String(this._expiresAt));
  }

  _clearTokens() {
    this._accessToken = null;
    this._refreshTokenValue = null;
    this._expiresAt = 0;

    if (typeof window === 'undefined') return;
    window.localStorage.removeItem(STORAGE_KEYS.accessToken);
    window.localStorage.removeItem(STORAGE_KEYS.refreshToken);
    window.localStorage.removeItem(STORAGE_KEYS.expiresAt);
  }

  /** `POST /api/auth/login` — só e-mail/senha (sem 2FA/SSO). Guarda o par de tokens devolvido. */
  async login(email, password) {
    const { data } = await this.request.post('/login', { email, password });
    this._storeTokens(data);
    return data;
  }

  /**
   * `POST /api/auth/logout` — best-effort: se a chamada falhar (rede fora,
   * token já vencido), o logout no front-end acontece do mesmo jeito, então
   * nunca deixa o usuário "preso" numa sessão que não sai mais só porque o
   * servidor não respondeu.
   */
  async logout() {
    try {
      await this.request.post('/logout', this._refreshTokenValue ? { refreshToken: this._refreshTokenValue } : {});
    } catch {
      // Ignorado de propósito — ver o JSDoc do método.
    }

    this._forceLogout();
  }

  /** `POST /api/auth/recover-password` ("esqueci minha senha") — só o e-mail; o backend sempre responde 200, mesmo se o e-mail não existir. */
  async recoverPassword(email) {
    await this.request.post('/recover-password', { email });
  }

  /** `POST /api/auth/reset-password` ("recuperar senha", com o token recebido por e-mail) — troca a senha e invalida o token (uso único). */
  async resetPassword(token, newPassword) {
    await this.request.post('/reset-password', { token, newPassword });
  }

  /** `true` se não há access token válido mas há um refresh token pra tentar renovar (ver `EXPIRY_BUFFER_MS`). */
  mustRefreshToken() {
    if (!this._refreshTokenValue) return false;
    return !this._accessToken || Date.now() >= this._expiresAt - EXPIRY_BUFFER_MS;
  }

  /**
   * `POST /api/auth/refresh` — troca o refresh token por um par novo (o
   * backend rotaciona a cada uso: o antigo é revogado). Chamadas
   * concorrentes (várias requisições comuns descobrindo ao mesmo tempo que
   * precisam renovar) compartilham a mesma promise em vez de disparar um
   * refresh cada uma — duas chamadas em paralelo fariam a segunda falhar,
   * já que o refresh token da primeira já teria sido trocado.
   */
  async refreshToken() {
    if (!this._refreshTokenValue) {
      this._forceLogout();
      throw new Error('Nenhum refresh token disponível.');
    }

    if (!this._refreshPromise) {
      this._refreshPromise = this.request
        .post('/refresh', { refreshToken: this._refreshTokenValue })
        .then(({ data }) => {
          this._storeTokens(data);
          return data.accessToken;
        })
        .catch((error) => {
          this._forceLogout();
          throw error;
        })
        .finally(() => {
          this._refreshPromise = null;
        });
    }

    return this._refreshPromise;
  }

  // Ponto único de "sair" no front-end — chamado tanto por `logout()` (saída
  // pedida pelo usuário) quanto por `refreshToken()` quando o refresh token
  // também está vencido/inválido (sessão não tem mais como continuar).
  // Sempre limpa o estado local e manda pra tela de login, mesmo sem
  // resposta nenhuma do backend — é o "logout via front-end" pedido.
  _forceLogout() {
    this._clearTokens();

    if (typeof window !== 'undefined') {
      window.location.href = '/login';
    }
  }
}
