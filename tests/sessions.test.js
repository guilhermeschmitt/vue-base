import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import Core from '../src/Core';
import AuthService from '../src/services/AuthService';
import { useModal } from '../src/composables/modal';
import { describeUserAgent } from '../src/utils/userAgent';
import ActiveSessions from '../src/views/settings/ActiveSessions.vue';
import { API_URL, createFakeBackend } from './support/fakeBackend';

const CHROME = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/140.0 Safari/537.36';
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1.15 Version/19.0 Safari/604.1';

const session = (id, userAgent, current = false) => ({
  id,
  userAgent,
  ip: '10.0.0.1',
  createdAt: '2026-12-20T10:00:00Z',
  lastUsedAt: '2026-12-26T10:00:00Z',
  current,
});

let backend;
let sessions;

beforeEach(() => {
  localStorage.clear();
  backend = createFakeBackend();
  sessions = [session('a', CHROME, true), session('b', IPHONE)];
  backend.routes['GET /auth/sessions'] = () => ({ status: 200, data: sessions });
  backend.routes['DELETE /auth/sessions/b'] = () => {
    sessions = sessions.filter((item) => item.id !== 'b');
    return { status: 200 };
  };
  backend.routes['DELETE /auth/sessions/a'] = () => ({ status: 200 });
  backend.routes['DELETE /auth/sessions/others'] = () => {
    sessions = sessions.filter((item) => item.current);
    return { status: 200 };
  };
  backend.routes['DELETE /auth/sessions'] = () => ({ status: 200 });
  Core._baseURL = API_URL;
  vi.stubGlobal('location', { href: '/', reload: vi.fn() });
  const tokens = backend.issueTokens();
  localStorage.setItem('e-auth-access-token', tokens.accessToken);
  localStorage.setItem('e-auth-expires-at', String(Date.now() + 900000));
  localStorage.setItem('e-auth-refresh-token', tokens.refreshToken);
  Core._auth = new AuthService();
});

afterEach(() => {
  Core._auth = undefined;
  useModal().modalState.visible = false;
  vi.unstubAllGlobals();
});

const button = (wrapper, label) => wrapper.findAll('button').find((item) => item.text() === label);
const rows = (wrapper) => wrapper.findAll('li');

async function open() {
  const wrapper = mount(ActiveSessions);
  await vi.waitFor(() => expect(rows(wrapper).length).toBeGreaterThan(0));
  return wrapper;
}

// Clica e confirma no modal (o `EModalContainer` fica no layout, fora deste componente).
async function confirm(wrapper, trigger) {
  await trigger.trigger('click');
  expect(useModal().modalState.visible).toBe(true);
  await useModal().handleConfirm();
  await flushPromises();
}

describe('describeUserAgent', () => {
  it('diz navegador e sistema, com um texto para o que não reconhece', () => {
    expect(describeUserAgent(CHROME)).toBe('Chrome on Windows');
    expect(describeUserAgent(IPHONE)).toBe('Safari on iOS');
    expect(describeUserAgent('curl/8.0')).toBe('Unknown device');
    expect(describeUserAgent(null)).toBe('Unknown device');
  });
});

describe('sessões ativas', () => {
  it('lista os dispositivos, marca o atual e avisa do token já emitido', async () => {
    const wrapper = await open();

    expect(rows(wrapper)).toHaveLength(2);
    expect(rows(wrapper)[0].text()).toContain('Chrome on Windows');
    expect(rows(wrapper)[0].text()).toContain('This device');
    expect(rows(wrapper)[1].text()).not.toContain('This device');
    expect(wrapper.text()).toContain('up to 15 minutes');
  });

  it('encerra outro dispositivo e continua logado', async () => {
    const wrapper = await open();

    await confirm(wrapper, rows(wrapper)[1].find('button'));
    await vi.waitFor(() => expect(rows(wrapper)).toHaveLength(1));

    expect(Core.auth.isAuthenticated).toBe(true);
    expect(location.href).toBe('/');
  });

  it('encerra as outras sessões e continua logado', async () => {
    const wrapper = await open();

    await confirm(wrapper, button(wrapper, 'End other sessions'));
    await vi.waitFor(() => expect(rows(wrapper)).toHaveLength(1));

    expect(backend.calls('DELETE /auth/sessions/others')).toHaveLength(1);
    expect(Core.auth.isAuthenticated).toBe(true);
  });

  it.each([
    ['a sessão atual', (wrapper) => rows(wrapper)[0].find('button'), 'DELETE /auth/sessions/a'],
    ['todas', (wrapper) => button(wrapper, 'End all sessions'), 'DELETE /auth/sessions'],
  ])('encerrar %s limpa os tokens e vai ao login', async (_, pick, route) => {
    const wrapper = await open();

    await confirm(wrapper, pick(wrapper));
    await vi.waitFor(() => expect(location.href).toBe('/login'));

    expect(backend.calls(route)).toHaveLength(1);
    expect(Core.auth.isAuthenticated).toBe(false);
    expect(localStorage.getItem('e-auth-refresh-token')).toBeNull();
  });
});
