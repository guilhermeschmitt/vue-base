import { shallowRef } from 'vue';
import ApiService from './ApiService';
import Core from '../Core';
import { useAppInfo } from '../composables/appInfo';
import { decodeJwtPayload } from '../utils/jwt';
import { expandScreenPermissions } from '../utils/screenPermissions';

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

// Lock (Web Locks API) que deixa uma aba de cada vez renovar a sessão.
const REFRESH_LOCK = 'e-auth-refresh';

// Sem Web Locks (contexto não seguro, ex. http fora do localhost): quanto esperar, depois de uma renovação
// recusada, pelos tokens de outra aba que renovou ao mesmo tempo.
const CONCURRENT_REFRESH_WAIT_MS = 1000;

// O que identifica o contexto de um token: o cliente e se é como membro (role `USER`) ou como equipe.
function contextOf(accessToken) {
  const payload = decodeJwtPayload(accessToken);
  return payload ? `${payload.clientId ?? ''}:${payload.role === 'USER' ? 'MEMBER' : 'WORK'}` : null;
}

// Só uma recusa do servidor encerra a sessão. Sem resposta (rede), 5xx, 408 e 429 são falhas passageiras:
// o refresh token pode continuar válido.
function isRefusal(error) {
  const status = error?.response?.status;
  return status >= 400 && status < 500 && status !== 408 && status !== 429;
}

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
 * manual, se precisar. Quando o servidor recusa o refresh token (vencido,
 * inválido ou já usado — o backend rotaciona a cada uso), `refreshToken()`
 * limpa a sessão local e redireciona pro login sozinha. Numa falha passageira
 * (rede, 5xx, 408, 429) só rejeita: a sessão fica para a próxima tentativa.
 *
 * Várias abas dividem a mesma sessão: antes de usar ou renovar o token, o
 * serviço relê o `localStorage` e adota o par que outra aba já tenha gravado
 * (ver `_syncFromStorage`). Uma falha de renovação só apaga o que está no
 * armazenamento se ainda for o token que falhou.
 *
 * @example
 * await Core.auth.login('user@example.com', 'senha123');
 * // ...
 * await Core.auth.logout();
 */
export default class AuthService extends ApiService {
  // Reativo: quem depende de haver sessão (`useEventStream`) reage ao login e ao logout.
  _accessTokenRef = shallowRef(readStoredToken(STORAGE_KEYS.accessToken));
  _refreshTokenValue = readStoredToken(STORAGE_KEYS.refreshToken);
  _expiresAt = Number(readStoredToken(STORAGE_KEYS.expiresAt)) || 0;
  _refreshPromise = null;
  // Usuário (claim `sub`) com que esta aba está trabalhando, pra perceber que outra aba trocou de conta.
  _subject = decodeJwtPayload(this._accessToken)?.sub ?? null;
  _reloading = false;
  // Contexto das telas abertas nesta aba (ver `contextOf`): muda quando outra aba troca.
  _context = contextOf(this._accessToken);

  // URL local (`URL.createObjectURL`) da última foto de perfil buscada —
  // guardada só pra poder revogar (`URL.revokeObjectURL`) antes de criar a
  // próxima, ou ao remover a foto; ver `_syncAvatarFromApi`.
  _avatarObjectUrl = null;

  constructor() {
    super();
    // Restaura a role também num F5 (sessão sobrevivendo via localStorage),
    // não só depois de um login/refresh novo — ver `_syncRoleFromAccessToken`.
    this._syncRoleFromAccessToken();
    // Sem `await` de propósito — o constructor não pode ser assíncrono; o
    // perfil/avatar só chegam quando a resposta voltar, sem travar nada
    // nesse meio tempo. Ver `_syncUserFromApi`/`_syncAvatarFromApi`.
    this._syncUserFromApi();
    this._syncAvatarFromApi();
    this._syncContextsFromApi();
  }

  get _accessToken() {
    return this._accessTokenRef.value;
  }

  set _accessToken(value) {
    this._accessTokenRef.value = value;
  }

  config() {
    return {
      baseURL: Core.baseURL,
      resource: 'auth',
    };
  }

  /** Access token vigente, ou `null` se não houver sessão (reativo). */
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
    this._subject = decodeJwtPayload(accessToken)?.sub ?? null;
    this._context = contextOf(accessToken);
    this._syncRoleFromAccessToken();

    if (typeof window === 'undefined') return;
    window.localStorage.setItem(STORAGE_KEYS.accessToken, accessToken);
    window.localStorage.setItem(STORAGE_KEYS.expiresAt, String(this._expiresAt));
    // Por último: é pelo refresh token que as outras abas percebem o par novo.
    window.localStorage.setItem(STORAGE_KEYS.refreshToken, refreshToken);
  }

  /**
   * Traz pra memória o que outra aba gravou: um par renovado, ou o fim da sessão (logout). Se a outra aba
   * entrou com **outra conta** ou trocou de **contexto**, esta não assume os tokens dela com a tela anterior:
   * recarrega a página.
   */
  _syncFromStorage() {
    if (typeof window === 'undefined' || this._reloading) return;

    const refreshToken = readStoredToken(STORAGE_KEYS.refreshToken);
    if (refreshToken === this._refreshTokenValue) return;

    const accessToken = refreshToken ? readStoredToken(STORAGE_KEYS.accessToken) : null;
    const subject = decodeJwtPayload(accessToken)?.sub ?? null;

    const context = contextOf(accessToken);
    const changed = (before, now) => before && now && before !== now;

    if (changed(this._subject, subject) || changed(this._context, context)) {
      this._reloading = true;
      this._accessToken = null;
      this._refreshTokenValue = null;
      this._expiresAt = 0;
      window.location.reload();
      return;
    }

    this._accessToken = accessToken;
    this._refreshTokenValue = refreshToken;
    this._expiresAt = refreshToken ? Number(readStoredToken(STORAGE_KEYS.expiresAt)) || 0 : 0;
    this._subject = subject ?? this._subject;
    this._context = context ?? this._context;
    this._syncRoleFromAccessToken();
  }

  _isExpiring() {
    return Date.now() >= this._expiresAt - EXPIRY_BUFFER_MS;
  }

  /**
   * Lê a claim `role` (string única) do payload do access token vigente e
   * sincroniza em `appInfo.user.role` (`useAppInfo()`, mesma fonte que o
   * `ESidebarMenu` já usa pro perfil) — é daí que `usePermission()` lê a
   * role pra checar permissão de rota/menu/botão, então isso precisa
   * acontecer sempre que o access token muda: no `login()`/`refreshToken()`
   * (via `_storeTokens`) e na restauração de uma sessão existente do
   * `localStorage` num F5 (ver `constructor`). Só mexe em `user` quando há
   * token de verdade — sem sessão, não inventa um objeto `user` do nada.
   *
   * Também leva a claim `products` (opcional, `[{ id, code, name, path, logo }]`:
   * os produtos que o usuário acessa) pra `appInfo.user.products` — `[]` quando
   * o token não traz. Como vem do token, muda junto com ele (login/refresh).
   * Idem `departmentId` (departamento da pessoa, `null` sem) e
   * `managedDepartments` (ids dos que ela gere, `[]` sem — ver
   * `isDepartmentManager`). E a claim `screens` vira `appInfo.user.screens`
   * (`["USERS:VIEW", ...]`), as permissões de tela do `hasPermission`.
   * O claim `sub` vira `appInfo.user.id` (o id de quem está logado).
   */
  _syncRoleFromAccessToken() {
    if (!this._accessToken) return;

    const payload = decodeJwtPayload(this._accessToken);
    const role = payload?.role ?? null;
    const products = Array.isArray(payload?.products) ? payload.products : [];
    const departmentId = payload?.departmentId ?? null;
    const managedDepartments = Array.isArray(payload?.managedDepartments) ? payload.managedDepartments : [];
    const { appInfo, setAppInfo } = useAppInfo();
    const screens = expandScreenPermissions(payload?.screens);
    const id = payload?.sub != null ? Number(payload.sub) : null;
    setAppInfo({ user: { ...(appInfo.user || {}), id, role, products, departmentId, managedDepartments, screens } });
  }

  _clearTokens() {
    const ownRefreshToken = this._refreshTokenValue;
    this._accessToken = null;
    this._refreshTokenValue = null;
    this._expiresAt = 0;

    if (typeof window === 'undefined') return;
    // Tokens mais novos, gravados por outra aba, ficam.
    const storedRefreshToken = readStoredToken(STORAGE_KEYS.refreshToken);
    if (storedRefreshToken && storedRefreshToken !== ownRefreshToken) return;
    window.localStorage.removeItem(STORAGE_KEYS.accessToken);
    window.localStorage.removeItem(STORAGE_KEYS.refreshToken);
    window.localStorage.removeItem(STORAGE_KEYS.expiresAt);
  }

  /**
   * `POST /api/auth/login`. Sem segundo fator, abre a sessão: guarda os tokens e busca perfil
   * (`_syncUserFromApi`) e foto (`_syncAvatarFromApi`). Com ele ligado, devolve
   * `{ twoFactorRequired: true, challenge, expiresIn }` sem sessão — segue em `loginWithTwoFactor`.
   */
  async login(email, password) {
    const { data } = await this.request.post('/login', { email, password });
    if (!data.twoFactorRequired) await this._openSession(data);
    return data;
  }

  /** `POST /api/auth/login/two-factor` — segunda etapa, com o código do app ou um de recuperação. */
  async loginWithTwoFactor(challenge, code) {
    const { data } = await this.request.post('/login/two-factor', { challenge, code });
    await this._openSession(data);
    return data;
  }

  async _openSession(tokens) {
    this._storeTokens(tokens);
    await Promise.all([this._syncUserFromApi(), this._syncAvatarFromApi(), this._syncContextsFromApi()]);
  }

  /**
   * `GET /api/auth/contexts` — onde a pessoa pode entrar:
   * `[{ kind: 'WORK' | 'MEMBER', clientId, clientName, current }]`.
   */
  async contexts() {
    return (await this.request.get('/contexts')).data;
  }

  /**
   * `POST /api/auth/context` — passa a sessão pro outro contexto, guarda os tokens novos e recarrega a app em `path` (raiz):
   * nada do contexto anterior (usuário, notificações, conexões SSE, telas) sobrevive. Contexto que não é da
   * pessoa: rejeita com 404 e a sessão fica como estava.
   */
  async switchContext({ kind, clientId }, path = '/') {
    if (this.mustRefreshToken()) await this.refreshToken();

    const change = async () => {
      this._syncFromStorage();
      // `anonymous` com o header à mão: os interceptors tentariam renovar, e a renovação espera este mesmo lock.
      const { data } = await this.request.post(
        '/context',
        { kind, clientId },
        { anonymous: true, headers: { Authorization: `Bearer ${this._accessToken}` } },
      );
      // A página vai ser trocada: nada de a falha de uma requisição em andamento redirecionar pro login.
      this._reloading = true;
      this._storeTokens(data);
    };

    const locks = globalThis.navigator?.locks;
    await (locks ? locks.request(REFRESH_LOCK, change) : change());
    window.location.assign(path);
  }

  // Alimenta o seletor de contexto (`appInfo.user.contexts`). Best-effort, como `_syncUserFromApi`.
  async _syncContextsFromApi() {
    if (!this._accessToken) return;

    try {
      const data = await this.contexts();
      const { appInfo, setAppInfo } = useAppInfo();
      setAppInfo({ user: { ...(appInfo.user || {}), contexts: Array.isArray(data) ? data : [] } });
    } catch {
      // Back-end sem contextos ou fora do ar: sem seletor.
    }
  }

  /** `GET /api/auth/two-factor` — `{ enabled, recoveryCodesLeft }`. */
  async getTwoFactor() {
    return (await this.request.get('/two-factor')).data;
  }

  /** `{ secret, otpauthUri }` pro app autenticador; nada fica ligado até `enableTwoFactor`. */
  async setupTwoFactor() {
    return (await this.request.post('/two-factor/setup')).data;
  }

  /** Liga com a senha e um código do app; devolve `{ recoveryCodes }`, que só aparecem desta vez. */
  async enableTwoFactor(password, code) {
    return (await this.request.post('/two-factor/enable', { password, code })).data;
  }

  async disableTwoFactor(password, code) {
    await this.request.post('/two-factor/disable', { password, code });
  }

  /** Troca os códigos de recuperação: `{ recoveryCodes }`. */
  async regenerateRecoveryCodes(password, code) {
    return (await this.request.post('/two-factor/recovery-codes', { password, code })).data;
  }

  /** `GET /api/auth/me` — perfil do usuário logado (`{ email, name }`). Chamada automaticamente após login e na restauração de sessão (ver `_syncUserFromApi`) — exposta aqui só pra quem quiser recarregar o perfil sob demanda. */
  async me() {
    const { data } = await this.request.get('/me');
    return data;
  }

  _applyProfile({ email, name, document = null, pending = [] }) {
    const { appInfo, setAppInfo } = useAppInfo();
    setAppInfo({ user: { ...(appInfo.user || {}), email, name, document, pending } });
  }

  /**
   * `PUT /api/auth/me/profile` — a própria pessoa preenche o que está vazio no cadastro (`{ name, document,
   * email }`; o que já tem valor não muda) e `appInfo.user` é atualizado com a resposta.
   */
  async completeProfile(profile) {
    const { data } = await this.request.put('/me/profile', profile);
    this._applyProfile(data);
    return data;
  }

  /**
   * Busca `GET /api/auth/me` e mescla `{ email, name }` em `appInfo.user`
   * (`useAppInfo()`, mesmo destino de `_syncRoleFromAccessToken`) — é dali
   * que o `ESidebarMenu` já lê `name` pro perfil (`email` fica disponível
   * pra quem quiser, sem uso automático na UI da lib ainda). Chamada depois
   * de um login novo (`login()`, com `await`) e na restauração de uma
   * sessão existente (`constructor`, sem `await` — ver lá). Best-effort:
   * uma falha (rede fora, endpoint indisponível) não derruba o login nem a
   * restauração da sessão, só deixa `name`/`email` como já estavam (ex.: o
   * que foi passado em `Core.init(..., { user })`, se algo).
   */
  async _syncUserFromApi() {
    if (!this._accessToken) return;

    try {
      this._applyProfile(await this.me());
    } catch {
      // Ignorado de propósito — ver JSDoc.
    }
  }

  /**
   * Busca `GET /api/auth/me/profile-picture` (bytes crus, com o
   * Content-Type armazenado) e sincroniza em `appInfo.user.avatar` como um
   * object URL local (`URL.createObjectURL` — um `<img src>` não consegue
   * mandar o header `Authorization`, então não dá pra apontar direto pro
   * endpoint). Chamada na restauração de sessão (`constructor`, sem
   * `await`) e depois de login (`login()`, com `await`), igual
   * `_syncUserFromApi` — também chamada de novo depois de
   * `uploadProfilePicture`, pra `avatar` refletir o que ficou salvo de
   * verdade em vez de só assumir que a chamada funcionou.
   *
   * Sem foto salva, o backend responde 404 — tratado como "sem avatar", não
   * como erro (best-effort, igual `_syncUserFromApi`): qualquer falha (404,
   * rede fora, etc.) só deixa `avatar` como estava antes.
   */
  async _syncAvatarFromApi() {
    if (!this._accessToken) return;

    try {
      const { data } = await this.request.get('/me/profile-picture', { responseType: 'blob' });
      this._setAvatarUrl(URL.createObjectURL(data));
    } catch {
      // Sem foto salva (404) ou qualquer outra falha — ver JSDoc.
    }
  }

  // Ponto único que atualiza `appInfo.user.avatar`, revogando o object URL
  // anterior antes de trocar (ou de limpar, com `url: null`) — evita vazar
  // memória a cada foto nova.
  _setAvatarUrl(url) {
    if (this._avatarObjectUrl) URL.revokeObjectURL(this._avatarObjectUrl);
    this._avatarObjectUrl = url;

    const { appInfo, setAppInfo } = useAppInfo();
    setAppInfo({ user: { ...(appInfo.user || {}), avatar: url } });
  }

  /**
   * `POST /api/auth/me/profile-picture` (multipart) — troca a foto de
   * perfil e já resincroniza `appInfo.user.avatar` com o que ficou salvo
   * (`_syncAvatarFromApi`) em vez de só assumir que a chamada funcionou.
   */
  async uploadProfilePicture(file) {
    const formData = new FormData();
    formData.append('file', file);

    // Sem isso, o `Content-Type: application/json` padrão da instância (ver
    // `HttpRequest.js`) venceria e quebraria o multipart — `undefined`
    // remove o header por completo, deixando o navegador montar o
    // `multipart/form-data; boundary=...` sozinho (só ele sabe o boundary
    // certo; um `Content-Type` explícito sem boundary faz o servidor não
    // conseguir separar as partes do corpo).
    await this.request.post('/me/profile-picture', formData, {
      headers: { 'Content-Type': undefined },
    });

    await this._syncAvatarFromApi();
  }

  /** `DELETE /api/auth/me/profile-picture` — remove a foto de perfil e limpa `appInfo.user.avatar` (volta a mostrar o ícone genérico no `ESidebarMenu`). */
  async deleteProfilePicture() {
    await this.request.delete('/me/profile-picture');
    this._setAvatarUrl(null);
  }

  /**
   * `POST /api/auth/logout` — best-effort: se a chamada falhar (rede fora,
   * token já vencido), o logout no front-end acontece do mesmo jeito, então
   * nunca deixa o usuário "preso" numa sessão que não sai mais só porque o
   * servidor não respondeu.
   */
  async logout() {
    // Revoga o token vigente, que pode ter sido renovado por outra aba.
    const revoke = () => {
      this._syncFromStorage();
      const body = this._refreshTokenValue ? { refreshToken: this._refreshTokenValue } : {};
      // `_retried`: a repetição automática do interceptor reenviaria o corpo com o token já trocado.
      return this.request.post('/logout', body, { _retried: true });
    };

    try {
      // A renovação troca o refresh token, então acontece antes de montar o corpo.
      if (this.mustRefreshToken()) await this.refreshToken();
      try {
        await revoke();
      } catch (error) {
        if (error.response?.status !== 401) throw error;
        await this.refreshToken();
        await revoke();
      }
    } catch {
      // Ignorado de propósito — ver o JSDoc do método.
    }

    this._syncFromStorage();
    this._forceLogout();
  }

  /** `GET /api/auth/sessions` — `[{ id, userAgent, ip, createdAt, lastUsedAt, current }]`, a mais recente primeiro. */
  async listSessions() {
    return (await this.request.get('/sessions')).data;
  }

  /** `DELETE /api/auth/sessions/{id}`. Encerrar a própria sessão leva ao login. */
  async endSession({ id, current }) {
    await this.request.delete(`/sessions/${id}`);
    if (current) this._leave();
  }

  /** `DELETE /api/auth/sessions/others` — todas menos esta. */
  async endOtherSessions() {
    await this.request.delete('/sessions/others');
  }

  /** `DELETE /api/auth/sessions` — todas, inclusive esta: o token deixa de valer, então vai direto ao login. */
  async endAllSessions() {
    await this.request.delete('/sessions');
    this._leave();
  }

  // Sessão encerrada no servidor: nada a revogar, só sair no front-end.
  _leave() {
    this._syncFromStorage();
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
    this._syncFromStorage();
    if (!this._refreshTokenValue) return false;
    return !this._accessToken || this._isExpiring();
  }

  /**
   * `POST /api/auth/refresh` — troca o refresh token por um par novo (o
   * backend rotaciona a cada uso: o antigo é revogado). Chamadas
   * concorrentes (várias requisições comuns descobrindo ao mesmo tempo que
   * precisam renovar) compartilham a mesma promise em vez de disparar um
   * refresh cada uma — duas chamadas em paralelo fariam a segunda falhar,
   * já que o refresh token da primeira já teria sido trocado. Entre abas, um
   * lock do navegador faz o mesmo papel, e quem entra depois usa o par que a
   * anterior gravou em vez de renovar de novo.
   */
  async refreshToken() {
    if (!this._refreshPromise) {
      const locks = globalThis.navigator?.locks;
      const renew = () => this._renewSession();

      this._refreshPromise = (locks ? locks.request(REFRESH_LOCK, renew) : renew()).finally(() => {
        this._refreshPromise = null;
      });
    }

    return this._refreshPromise;
  }

  // Devolve um access token válido: o que outra aba já renovou ou o de um `POST /refresh`.
  async _renewSession() {
    const previousAccessToken = this._accessToken;
    this._syncFromStorage();

    if (this._accessToken && this._accessToken !== previousAccessToken && !this._isExpiring()) {
      return this._accessToken;
    }

    const usedRefreshToken = this._refreshTokenValue;
    if (!usedRefreshToken) {
      this._forceLogout({ keepDestination: true });
      throw new Error('Nenhum refresh token disponível.');
    }

    try {
      const { data } = await this.request.post('/refresh', { refreshToken: usedRefreshToken });
      this._storeTokens(data);
      return data.accessToken;
    } catch (error) {
      if (!globalThis.navigator?.locks) {
        await new Promise((resolve) => setTimeout(resolve, CONCURRENT_REFRESH_WAIT_MS));
      }

      // Recusado porque outra aba trocou o token primeiro: a sessão continua com o dela.
      this._syncFromStorage();
      if (this._refreshTokenValue && this._refreshTokenValue !== usedRefreshToken) {
        return this._accessToken;
      }

      if (isRefusal(error)) this._forceLogout({ keepDestination: true });
      throw error;
    }
  }

  // Ponto único de "sair" no front-end — chamado tanto por `logout()` (saída
  // pedida pelo usuário) quanto por `refreshToken()` quando o refresh token
  // também está vencido/inválido (sessão não tem mais como continuar).
  // Sempre limpa o estado local e manda pra tela de login, mesmo sem
  // resposta nenhuma do backend — é o "logout via front-end" pedido.
  // `keepDestination`: a sessão venceu (não foi a pessoa que saiu), então o login volta pra onde ela estava indo.
  _forceLogout({ keepDestination = false } = {}) {
    // Outra conta entrou em outra aba: a página já está recarregando.
    if (this._reloading) return;

    this._clearTokens();

    if (typeof window !== 'undefined') {
      const { pathname, search } = window.location;
      const destination = keepDestination && pathname && !['/', '/login'].includes(pathname) ? pathname + search : '';
      window.location.href = destination ? `/login?redirect=${encodeURIComponent(destination)}` : '/login';
    }
  }
}
