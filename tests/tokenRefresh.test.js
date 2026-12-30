import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Core from '../src/Core';
import AuthService from '../src/services/AuthService';
import CrudService from '../src/services/CrudService';
import { useAppInfo } from '../src/composables/appInfo';
import { API_URL, createFakeBackend } from './support/fakeBackend';

class ProductService extends CrudService {
  config() {
    return { baseURL: API_URL, resource: 'products' };
  }
}

let backend;

// Grava no `localStorage` uma sessão como a que um login deixa.
function storeSession(tokens, { expiresInMs = tokens.expiresIn * 1000 } = {}) {
  localStorage.setItem('e-auth-access-token', tokens.accessToken);
  localStorage.setItem('e-auth-expires-at', String(Date.now() + expiresInMs));
  localStorage.setItem('e-auth-refresh-token', tokens.refreshToken);
}

// Cada aba é uma instância própria de `AuthService` sobre o mesmo `localStorage`.
function openTab() {
  Core._auth = new AuthService();
  return Core._auth;
}

// jsdom não tem Web Locks: fila simples, um pedido de cada vez.
function fakeLocks() {
  let queue = Promise.resolve();
  return {
    request: vi.fn((name, callback) => {
      const result = queue.then(callback);
      queue = result.catch(() => {});
      return result;
    }),
  };
}

const useLocks = (locks) => vi.stubGlobal('navigator', { locks });

beforeEach(() => {
  localStorage.clear();
  useAppInfo().appInfo.user = null;
  backend = createFakeBackend();
  Core._baseURL = API_URL;
  vi.stubGlobal('location', { href: '/', reload: vi.fn() });
  useLocks(fakeLocks());
});

afterEach(() => {
  Core._auth = undefined;
  vi.useRealTimers();
});

describe('renovação do token', () => {
  it('renova antes de enviar quando o access token está para vencer', async () => {
    const old = backend.issueTokens();
    storeSession(old, { expiresInMs: 1000 });
    const auth = openTab();

    await new ProductService().loadRecord(1);

    expect(backend.calls('POST /auth/refresh')).toHaveLength(1);
    expect(backend.calls('GET /products/1')[0].token).toBe(auth.accessToken);
    expect(auth.accessToken).not.toBe(old.accessToken);
    expect(localStorage.getItem('e-auth-access-token')).toBe(auth.accessToken);
  });

  it('não renova um token ainda válido', async () => {
    storeSession(backend.issueTokens());
    openTab();

    await new ProductService().loadRecord(1);

    expect(backend.calls('POST /auth/refresh')).toHaveLength(0);
  });

  it('num 401 renova uma vez e repete a requisição', async () => {
    const tokens = backend.issueTokens();
    storeSession(tokens);
    openTab();
    backend.validAccessTokens.delete(tokens.accessToken);

    await expect(new ProductService().loadRecord(1)).resolves.toEqual({ ok: true });

    expect(backend.calls('POST /auth/refresh')).toHaveLength(1);
    expect(backend.calls('GET /products/1')).toHaveLength(2);
  });

  it('desiste quando a requisição repetida também toma 401', async () => {
    storeSession(backend.issueTokens());
    openTab();
    backend.routes['GET /products/1'] = () => ({ status: 401 });

    await expect(new ProductService().loadRecord(1)).rejects.toMatchObject({ response: { status: 401 } });

    expect(backend.calls('POST /auth/refresh')).toHaveLength(1);
    expect(backend.calls('GET /products/1')).toHaveLength(2);
  });

  it('requisições simultâneas compartilham uma renovação', async () => {
    storeSession(backend.issueTokens(), { expiresInMs: 0 });
    openTab();
    const service = new ProductService();

    await Promise.all([service.loadRecord(1), service.loadRecord(2), service.loadRecord(3)]);

    expect(backend.calls('POST /auth/refresh')).toHaveLength(1);
  });

  it('encerra a sessão quando o refresh token é recusado', async () => {
    const tokens = backend.issueTokens();
    storeSession(tokens, { expiresInMs: 0 });
    const auth = openTab();
    backend.validRefreshTokens.clear();

    await expect(auth.refreshToken()).rejects.toMatchObject({ response: { status: 401 } });

    expect(auth.isAuthenticated).toBe(false);
    expect(localStorage.getItem('e-auth-refresh-token')).toBeNull();
    expect(location.href).toBe('/login');
  });

  it('a sessão que venceu leva o destino para o login', async () => {
    Object.assign(location, { pathname: '/my-services/5', search: '?client=2' });
    const tokens = backend.issueTokens();
    storeSession(tokens, { expiresInMs: 0 });
    const auth = openTab();
    backend.validRefreshTokens.clear();

    await expect(auth.refreshToken()).rejects.toMatchObject({ response: { status: 401 } });

    expect(auth.isAuthenticated).toBe(false);
    expect(localStorage.getItem('e-auth-refresh-token')).toBeNull();
    expect(location.href).toBe('/login?redirect=%2Fmy-services%2F5%3Fclient%3D2');
  });

  it('logout revoga o refresh token e limpa a sessão', async () => {
    storeSession(backend.issueTokens());
    const auth = openTab();

    await auth.logout();

    expect(backend.validRefreshTokens.size).toBe(0);
    expect(localStorage.getItem('e-auth-access-token')).toBeNull();
    expect(location.href).toBe('/login');
  });

  it('logout com o access token vencido revoga o refresh token vigente', async () => {
    storeSession(backend.issueTokens(), { expiresInMs: 0 });
    const auth = openTab();

    await auth.logout();

    expect(backend.validRefreshTokens.size).toBe(0);
  });

  it('logout com o access token recusado pelo servidor revoga o refresh token vigente', async () => {
    const tokens = backend.issueTokens();
    storeSession(tokens);
    const auth = openTab();
    backend.validAccessTokens.delete(tokens.accessToken);

    await auth.logout();

    expect(backend.validRefreshTokens.size).toBe(0);
    expect(localStorage.getItem('e-auth-refresh-token')).toBeNull();
  });

  it.each([
    ['erro do servidor', () => ({ status: 503 })],
    ['limite de requisições', () => ({ status: 429 })],
    [
      'falha de rede',
      () => {
        throw new Error('Network Error');
      },
    ],
  ])('mantém a sessão quando o refresh falha por %s', async (_, route) => {
    storeSession(backend.issueTokens(), { expiresInMs: 0 });
    const auth = openTab();
    backend.routes['POST /auth/refresh'] = route;

    await expect(auth.refreshToken()).rejects.toBeDefined();

    expect(localStorage.getItem('e-auth-refresh-token')).not.toBeNull();
    expect(location.href).toBe('/');

    // Passada a falha, a mesma sessão renova.
    delete backend.routes['POST /auth/refresh'];
    await expect(auth.refreshToken()).resolves.toBeDefined();
  });
});

describe('renovação do token em duas abas', () => {
  function openTwoTabs({ expiresInMs = 0, sub = 1 } = {}) {
    const tokens = backend.issueTokens(sub);
    storeSession(tokens, { expiresInMs });
    return { tokens, first: new AuthService(), second: new AuthService() };
  }

  it('com Web Locks, só uma aba chama o refresh e a outra usa o par dela', async () => {
    const locks = fakeLocks();
    useLocks(locks);
    const { first, second } = openTwoTabs();

    const [a, b] = await Promise.all([first.refreshToken(), second.refreshToken()]);

    expect(backend.calls('POST /auth/refresh')).toHaveLength(1);
    expect(a).toBe(b);
    expect(locks.request).toHaveBeenCalledWith('e-auth-refresh', expect.any(Function));
    expect(location.href).toBe('/');
  });

  it('a aba parada adota o par que a outra renovou, sem novo refresh', async () => {
    const { first, second } = openTwoTabs();
    await first.refreshToken();

    expect(second.mustRefreshToken()).toBe(false);
    expect(second.accessToken).toBe(first.accessToken);
    expect(backend.calls('POST /auth/refresh')).toHaveLength(1);
  });

  it('sem Web Locks, a aba recusada espera o par da outra e mantém a sessão', async () => {
    useLocks(undefined);
    vi.useFakeTimers();
    const { first, second } = openTwoTabs();

    const both = Promise.all([first.refreshToken(), second.refreshToken()]);
    await vi.advanceTimersByTimeAsync(1100);
    const [a, b] = await both;

    expect(backend.calls('POST /auth/refresh')).toHaveLength(2);
    expect(a).toBe(b);
    expect(first.isAuthenticated && second.isAuthenticated).toBe(true);
    expect(localStorage.getItem('e-auth-access-token')).toBe(a);
    expect(location.href).toBe('/');
  });

  it('o logout numa aba encerra a outra', async () => {
    const { first, second } = openTwoTabs({ expiresInMs: 900_000 });

    await first.logout();

    expect(second.mustRefreshToken()).toBe(false);
    expect(second.isAuthenticated).toBe(false);
  });

  it('recarrega a página quando a outra aba entra com outra conta', () => {
    const { second } = openTwoTabs({ expiresInMs: 900_000 });
    const other = backend.issueTokens(2);
    storeSession(other);

    expect(second.mustRefreshToken()).toBe(false);

    expect(location.reload).toHaveBeenCalledTimes(1);
    expect(second.accessToken).toBeNull();
    // A sessão da outra conta continua guardada.
    expect(localStorage.getItem('e-auth-refresh-token')).toBe(other.refreshToken);
  });
});
