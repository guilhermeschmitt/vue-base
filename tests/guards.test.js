import { beforeEach, describe, expect, it } from 'vitest';
import { createMemoryHistory, createRouter } from 'vue-router';
import Core from '../src/Core';
import { useAppInfo } from '../src/composables/appInfo';
import { withProduct } from '../src/composables/permission';
import crudRoute from '../src/router/createCrudRoute';
import notFoundRoute from '../src/router/notFoundRoute';
import { publicRoutes } from '../src/router/publicRoutes';
import { registerRouterGuards } from '../src/router/guards';

const Screen = { render: () => null };
const { appInfo } = useAppInfo();

// O guard só consulta `isAuthenticated` e `mustRefreshToken()` do `Core.auth`.
const session = ({ isAuthenticated = false, canRefresh = false } = {}) => {
  Core._auth = { isAuthenticated, mustRefreshToken: () => canRefresh };
};

let router;

async function visit(path) {
  await router.push(path);
  return router.currentRoute.value.name;
}

beforeEach(() => {
  appInfo.user = null;
  session();
  router = createRouter({
    history: createMemoryHistory(),
    routes: [
      ...publicRoutes,
      { path: '/', name: 'home', component: Screen },
      ...crudRoute({
        module: 'admin',
        path: 'users',
        componentList: Screen,
        componentForm: Screen,
        permissions: { VIEW: 'USERS:VIEW', INSERT: 'USERS:ADD', EDIT: 'USERS:EDIT' },
      }),
      { path: '/tasks', name: 'tasks', component: Screen, meta: { permission: withProduct('FLW') } },
      notFoundRoute,
    ],
  });
  registerRouterGuards(router);
});

describe('guarda de rota', () => {
  it('manda quem não tem sessão da rota protegida para o login', async () => {
    expect(await visit('/users')).toBe('base.login');
  });

  it('leva o destino para o login', async () => {
    await visit('/users?client=2');
    expect(router.currentRoute.value.query.redirect).toBe('/users?client=2');
  });

  it('manda quem não tem sessão de uma rota inexistente para o login', async () => {
    expect(await visit('/nada')).toBe('base.login');
  });

  it('mostra a 404 para quem tem sessão e acessa uma rota inexistente', async () => {
    session({ isAuthenticated: true });
    expect(await visit('/nada')).toBe('base.not-found');
  });

  it('trata como sessão um access token vencido com refresh token', async () => {
    session({ canRefresh: true });
    expect(await visit('/nada')).toBe('base.not-found');
  });

  it('mostra a 404 para quem tem sessão sem a permissão', async () => {
    session({ isAuthenticated: true });
    appInfo.user = { role: 'USER', screens: ['USERS:VIEW'] };

    expect(await visit('/users')).toBe('admin.users.list');
    expect(await visit('/users/1/visualizar')).toBe('admin.users.view');
    expect(await visit('/users/adicionar')).toBe('base.not-found');
    expect(await visit('/users/1/editar')).toBe('base.not-found');
  });

  it('barra a rota de um produto não contratado', async () => {
    session({ isAuthenticated: true });
    appInfo.user = { role: 'USER', products: [] };
    expect(await visit('/tasks')).toBe('base.not-found');

    appInfo.user = { role: 'USER', products: [{ code: 'FLW' }] };
    expect(await visit('/tasks')).toBe('tasks');
  });

  it('deixa passar rota sem permissão exigida', async () => {
    expect(await visit('/login')).toBe('base.login');
    expect(await visit('/')).toBe('home');
  });
});
