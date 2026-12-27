// Back-end falso no lugar da rede: um adapter do axios, então os interceptors reais de `HttpRequest.js` rodam.
import axios, { AxiosError } from 'axios';

export const API_URL = 'http://api.test/api';

/** JWT sem assinatura válida: o cliente só lê o payload. */
export function fakeJwt(payload) {
  return `header.${Buffer.from(JSON.stringify(payload)).toString('base64url')}.signature`;
}

/**
 * `createFakeBackend()` — precisa ser chamado antes de criar os services (o `axios.create` copia o adapter).
 * O refresh token é de uso único, como no java-test.
 */
export function createFakeBackend() {
  let sequence = 0;
  const backend = {
    requests: [],
    validRefreshTokens: new Set(),
    validAccessTokens: new Set(),
    /** Rotas extras, por `'MÉTODO /caminho'`: devolvem `{ status, data }`. */
    routes: {},

    issueTokens(sub = 1, claims = {}, expiresIn = 900) {
      sequence += 1;
      const tokens = {
        accessToken: fakeJwt({ sub: String(sub), role: 'USER', seq: sequence, ...claims }),
        refreshToken: `refresh-${sub}-${sequence}`,
        expiresIn,
      };
      backend.validAccessTokens.add(tokens.accessToken);
      backend.validRefreshTokens.add(tokens.refreshToken);
      return tokens;
    },

    calls(route) {
      return backend.requests.filter((request) => request.route === route);
    },
  };

  function answer(route, body, token) {
    if (backend.routes[route]) return backend.routes[route]({ body, token });

    if (route === 'POST /auth/refresh') {
      if (!backend.validRefreshTokens.delete(body.refreshToken)) return { status: 401 };
      const sub = body.refreshToken.split('-')[1];
      return { status: 200, data: backend.issueTokens(sub) };
    }
    if (route === 'POST /auth/logout') {
      if (!backend.validAccessTokens.has(token)) return { status: 401 };
      backend.validRefreshTokens.delete(body?.refreshToken);
      return { status: 200 };
    }
    if (route === 'GET /auth/me') return { status: 200, data: { email: 'ana@test.dev', name: 'Ana' } };
    if (route === 'GET /auth/me/profile-picture') return { status: 404 };

    return backend.validAccessTokens.has(token) ? { status: 200, data: { ok: true } } : { status: 401 };
  }

  axios.defaults.adapter = async (config) => {
    const url = /^https?:/.test(config.url ?? '')
      ? config.url
      : [config.baseURL.replace(/\/$/, ''), (config.url ?? '').replace(/^\//, '')].filter(Boolean).join('/');
    const route = `${config.method.toUpperCase()} ${url.replace(API_URL, '').split('?')[0]}`;
    const body = typeof config.data === 'string' ? JSON.parse(config.data) : config.data;
    const token = String(config.headers.Authorization ?? '').replace('Bearer ', '') || null;
    backend.requests.push({ route, body, token });

    // Uma volta no loop de eventos, como a rede: deixa duas requisições se cruzarem.
    await new Promise((resolve) => setTimeout(resolve, 0));

    const { status, data } = answer(route, body, token);
    const response = { status, data, headers: {}, config, statusText: String(status) };
    if (status < 400) return response;
    throw new AxiosError(`HTTP ${status}`, AxiosError.ERR_BAD_REQUEST, config, null, response);
  };

  return backend;
}
