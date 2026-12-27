import axios from 'axios';
import { queryParamsHelper } from '../helpers/queryParamsHelper';
import Core from '../Core';

// `AuthService` (Core.auth) monta a própria instância de axios através
// desta mesma fábrica — os dois endpoints que não fazem sentido tentar
// "renovar antes de si mesmos" (login nunca teve sessão pra renovar; o
// próprio refresh não pode depender de um refresh anterior) são excluídos
// da lógica de renovação/retentativa abaixo, senão o refresh tentaria se
// autorrenovar antes de rodar.
const AUTH_NO_RETRY_PATHS = ['/login', '/login/two-factor', '/refresh', '/reset-password'];

function isAuthEndpoint(config) {
  return !!config?.baseURL?.endsWith('/auth') && AUTH_NO_RETRY_PATHS.includes(config.url);
}

const HttpRequest = (resource = '', baseURL = '', params = null) => {
  let URL = `${baseURL}/${resource}`;

  const headers = {
    'Content-Type': 'application/json',
  };

  const axiosInstance = axios.create({
    baseURL: URL,
    headers,
  });

  if (params) {
    axiosInstance.interceptors.request.use((config) => {
      config.params = {
        ...params,
        ...config.params,
      };

      config.paramsSerializer = queryParamsHelper.serializer;

      return config;
    });
  }

  // Autenticação — aplicada a TODA instância que passa por esta fábrica
  // (toda `ApiService`/`CrudService`, inclusive o próprio `AuthService`):
  // anexa o access token vigente e, se ele já está vencido (ou perto disso,
  // ver `EXPIRY_BUFFER_MS` em `AuthService.mustRefreshToken`), renova ANTES
  // de mandar a requisição — evita o vaivém de "manda, toma 401, renova,
  // manda de novo" no caso comum (usuário com a aba aberta há um tempo).
  axiosInstance.interceptors.request.use(async (config) => {
    // `anonymous`: rota sem login (página pública); o token de uma sessão aberta no navegador não vai junto.
    if (config.anonymous || isAuthEndpoint(config)) return config;

    const auth = Core.auth;
    if (!auth) return config;

    if (auth.mustRefreshToken()) {
      try {
        await auth.refreshToken();
      } catch {
        // Refresh recusado já fez o logout de front-end; numa falha passageira
        // a sessão fica (ver AuthService). A requisição original segue e falha
        // com 401 normalmente.
      }
    }

    if (auth.accessToken) {
      config.headers.Authorization = `Bearer ${auth.accessToken}`;
    }

    return config;
  });

  // Fallback reativo pro caso o access token vencer bem no meio do caminho
  // (corrida entre o check acima e a resposta do servidor): tenta renovar
  // UMA vez e repete a requisição original; se o refresh também falhar, ou
  // a nova tentativa também vier com 401, desiste — se o refresh foi
  // recusado, o logout de front-end já rodou dentro de `refreshToken()`.
  axiosInstance.interceptors.response.use(
    (response) => response,
    async (error) => {
      const { config, response } = error;

      if (response?.status !== 401 || !config || config.anonymous || config._retried || isAuthEndpoint(config)) {
        throw error;
      }

      const auth = Core.auth;
      if (!auth) throw error;

      config._retried = true;

      try {
        await auth.refreshToken();
      } catch {
        throw error;
      }

      config.headers.Authorization = `Bearer ${auth.accessToken}`;
      return axiosInstance(config);
    },
  );

  return axiosInstance;
};

export default HttpRequest;
