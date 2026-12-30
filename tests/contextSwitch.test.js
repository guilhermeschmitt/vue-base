import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import Core from '../src/Core';
import AuthService from '../src/services/AuthService';
import { useAppInfo } from '../src/composables/appInfo';
import EContextSwitcher from '../src/components/menu/EContextSwitcher.vue';
import { API_URL, createFakeBackend } from './support/fakeBackend';

const CONTEXTS = [
  { kind: 'WORK', clientId: 1, clientName: 'Acme', current: true },
  { kind: 'MEMBER', clientId: 2, clientName: 'Gym', current: false },
];

let backend;
let location;
let member;

function storeSession(tokens) {
  localStorage.setItem('e-auth-access-token', tokens.accessToken);
  localStorage.setItem('e-auth-expires-at', String(Date.now() + 900000));
  localStorage.setItem('e-auth-refresh-token', tokens.refreshToken);
}

beforeEach(async () => {
  localStorage.clear();
  backend = createFakeBackend();
  backend.routes['GET /auth/contexts'] = () => ({ status: 200, data: CONTEXTS });
  backend.routes['POST /auth/context'] = ({ body }) => {
    if (body.clientId !== 2) return { status: 404 };
    member = backend.issueTokens(1, { clientId: 2, role: 'USER' });
    return { status: 200, data: member };
  };
  Core._baseURL = API_URL;
  location = { href: '/', reload: vi.fn(), assign: vi.fn() };
  vi.stubGlobal('location', location);
  storeSession(backend.issueTokens(1, { clientId: 1, role: 'CLIENT_USER' }));
  Core._auth = new AuthService();
  await flushPromises();
  await new Promise((resolve) => setTimeout(resolve, 5));
});

afterEach(() => {
  Core._auth = undefined;
  vi.unstubAllGlobals();
});

describe('troca de contexto', () => {
  it('guarda os tokens novos e recarrega a app na raiz', async () => {
    await Core.auth.switchContext({ kind: 'MEMBER', clientId: 2 });

    const [call] = backend.calls('POST /auth/context');
    expect(call.body).toEqual({ kind: 'MEMBER', clientId: 2 });
    expect(call.token).toBeTruthy();
    expect(localStorage.getItem('e-auth-access-token')).toBe(member.accessToken);
    expect(localStorage.getItem('e-auth-refresh-token')).toBe(member.refreshToken);
    expect(location.assign).toHaveBeenCalledWith('/');
  });

  it('abre o caminho pedido no contexto novo', async () => {
    await Core.auth.switchContext({ kind: 'MEMBER', clientId: 2 }, '/my-services/5?client=2');

    expect(location.assign).toHaveBeenCalledWith('/my-services/5?client=2');
  });

  it('um contexto que não é da pessoa deixa a sessão como estava', async () => {
    const before = localStorage.getItem('e-auth-access-token');

    await expect(Core.auth.switchContext({ kind: 'MEMBER', clientId: 9 })).rejects.toThrow();

    expect(localStorage.getItem('e-auth-access-token')).toBe(before);
    expect(location.assign).not.toHaveBeenCalled();
  });

  it('outra aba que ficou no contexto anterior recarrega em vez de assumir o novo', async () => {
    const other = new AuthService();
    await Core.auth.switchContext({ kind: 'MEMBER', clientId: 2 });

    other.mustRefreshToken();

    expect(location.reload).toHaveBeenCalled();
    expect(other.accessToken).toBeNull();
  });

  it('o seletor lista os contextos e troca pelo escolhido', async () => {
    const switcher = mount(EContextSwitcher, { attachTo: document.body });

    await switcher.find('button').trigger('click');
    const options = [...document.querySelectorAll('[role="menuitem"]')];
    expect(options.map((option) => option.textContent.trim())).toEqual([
      expect.stringContaining('Acme · Work'),
      expect.stringContaining('Gym · Member'),
    ]);
    options[1].click();

    await vi.waitFor(() => expect(location.assign).toHaveBeenCalledWith('/'));
    switcher.unmount();
  });

  it('com um contexto só, o seletor não aparece', () => {
    const { appInfo, setAppInfo } = useAppInfo();
    setAppInfo({ user: { ...appInfo.user, contexts: [CONTEXTS[0]] } });

    expect(mount(EContextSwitcher).find('button').exists()).toBe(false);
  });
});
