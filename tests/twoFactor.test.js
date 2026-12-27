import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createMemoryHistory, createRouter } from 'vue-router';
import Core from '../src/Core';
import AuthService from '../src/services/AuthService';
import { useToast } from '../src/composables/toast';
import { saveFile } from '../src/utils/fileHelper';
import LoginForm from '../src/views/auth/LoginForm.vue';
import TwoFactor from '../src/views/settings/TwoFactor.vue';
import { API_URL, createFakeBackend } from './support/fakeBackend';

vi.mock('../src/utils/fileHelper', async (original) => ({ ...(await original()), saveFile: vi.fn() }));

const CODES = Array.from({ length: 10 }, (_, index) => `code-${index}`);

let backend;
let router;

beforeEach(async () => {
  localStorage.clear();
  backend = createFakeBackend();
  Core._baseURL = API_URL;
  vi.stubGlobal('location', { href: '/', reload: vi.fn() });
  Core._auth = new AuthService();
  const view = { render: () => null };
  router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: view },
      { path: '/login', component: view },
      { path: '/esqueci-senha', name: 'base.esqueci-senha', component: view },
    ],
  });
  await router.push('/login');
});

afterEach(() => {
  Core._auth = undefined;
  vi.unstubAllGlobals();
});

const button = (wrapper, label) => wrapper.findAll('button').find((item) => item.text() === label);
const see = (wrapper, text) => vi.waitFor(() => expect(wrapper.text()).toContain(text));

describe('login em duas etapas', () => {
  beforeEach(() => {
    backend.routes['POST /auth/login'] = () => ({
      status: 200,
      data: { twoFactorRequired: true, challenge: 'abc', expiresIn: 300 },
    });
  });

  async function secondStep() {
    const wrapper = mount(LoginForm, { global: { plugins: [router] } });
    await wrapper.find('#login-email').setValue('ana@test.dev');
    await wrapper.find('#login-password').setValue('senha');
    await wrapper.find('form').trigger('submit');
    await vi.waitFor(() => expect(wrapper.find('#login-code').exists()).toBe(true));
    return wrapper;
  }

  async function sendCode(wrapper, code) {
    await wrapper.find('#login-code').setValue(code);
    await wrapper.find('form').trigger('submit');
    await flushPromises();
  }

  it('pede o código sem abrir sessão e entra com ele', async () => {
    backend.routes['POST /auth/login/two-factor'] = () => ({ status: 200, data: backend.issueTokens() });
    const wrapper = await secondStep();
    expect(Core.auth.isAuthenticated).toBe(false);

    await sendCode(wrapper, '123456');

    await vi.waitFor(() => expect(router.currentRoute.value.path).toBe('/'));
    expect(backend.calls('POST /auth/login/two-factor')[0].body).toEqual({ challenge: 'abc', code: '123456' });
    expect(Core.auth.isAuthenticated).toBe(true);
  });

  it('aceita um código de recuperação no lugar do app', async () => {
    const wrapper = await secondStep();

    await button(wrapper, 'Use a recovery code').trigger('click');

    expect(wrapper.text()).toContain('Recovery code');
    expect(button(wrapper, 'Use the authenticator app')).toBeDefined();
  });

  it.each([
    [400, "That code didn't work"],
    [429, 'Too many attempts'],
  ])('com %i fica na etapa do código', async (status, message) => {
    backend.routes['POST /auth/login/two-factor'] = () => ({ status });
    const wrapper = await secondStep();

    await sendCode(wrapper, '000000');

    await see(wrapper, message);
    expect(wrapper.find('#login-code').exists()).toBe(true);
  });

  it('com 401 volta à senha, sem renovar nem deslogar', async () => {
    backend.routes['POST /auth/login/two-factor'] = () => ({ status: 401 });
    const wrapper = await secondStep();

    await sendCode(wrapper, '123456');

    await vi.waitFor(() => expect(wrapper.find('#login-password').exists()).toBe(true));
    expect(JSON.stringify(useToast().toasts)).toContain('Your sign-in expired');
    expect(backend.calls('POST /auth/refresh')).toHaveLength(0);
    expect(location.href).toBe('/');
  });

  it('com 403 mostra a mensagem da API', async () => {
    backend.routes['POST /auth/login/two-factor'] = () => ({ status: 403, data: { message: 'On vacation' } });
    const wrapper = await secondStep();

    await sendCode(wrapper, '123456');

    await see(wrapper, 'On vacation');
  });
});

describe('segundo fator na conta', () => {
  let enabled;

  beforeEach(() => {
    enabled = false;
    const tokens = backend.issueTokens();
    localStorage.setItem('e-auth-access-token', tokens.accessToken);
    localStorage.setItem('e-auth-expires-at', String(Date.now() + 900000));
    localStorage.setItem('e-auth-refresh-token', tokens.refreshToken);
    Core._auth = new AuthService();
    backend.routes['GET /auth/two-factor'] = () => ({
      status: 200,
      data: { enabled, recoveryCodesLeft: enabled ? 10 : 0 },
    });
    backend.routes['POST /auth/two-factor/setup'] = () => ({
      status: 200,
      data: { secret: 'JBSWY3DPEHPK3PXP', otpauthUri: 'otpauth://totp/Ana?secret=JBSWY3DPEHPK3PXP' },
    });
    backend.routes['POST /auth/two-factor/enable'] = () => {
      enabled = true;
      return { status: 200, data: { recoveryCodes: CODES } };
    };
    backend.routes['POST /auth/two-factor/disable'] = () => {
      enabled = false;
      return { status: 200 };
    };
  });

  it('ativa com QR code e chave em texto, e entrega os códigos para baixar', async () => {
    const wrapper = mount(TwoFactor);
    await see(wrapper, 'is off');

    await button(wrapper, 'Set up').trigger('click');
    await see(wrapper, 'JBSWY3DPEHPK3PXP');
    expect(wrapper.find('svg[role="img"] path').attributes('d').length).toBeGreaterThan(100);

    await wrapper.find('#two-factor-password').setValue('senha');
    await wrapper.find('#two-factor-code').setValue('123 456');
    await wrapper.find('form').trigger('submit');
    await see(wrapper, 'code-9');
    expect(backend.calls('POST /auth/two-factor/enable')[0].body).toEqual({ password: 'senha', code: '123456' });

    await button(wrapper, 'Download').trigger('click');
    const [blob, name] = vi.mocked(saveFile).mock.calls[0];
    expect(name).toBe('recovery-codes.txt');
    expect(await blob.text()).toContain('code-0\ncode-1');

    await button(wrapper, 'I saved my codes').trigger('click');
    await see(wrapper, '10 recovery codes left');
    expect(wrapper.text()).not.toContain('code-9');
  });

  it('desativa pedindo senha e código', async () => {
    enabled = true;
    const wrapper = mount(TwoFactor);
    await see(wrapper, 'is on');

    await button(wrapper, 'Turn off').trigger('click');
    await wrapper.find('#two-factor-password').setValue('senha');
    await wrapper.find('#two-factor-code').setValue('code-3');
    await wrapper.find('form').trigger('submit');

    await see(wrapper, 'is off');
    expect(backend.calls('POST /auth/two-factor/disable')[0].body).toEqual({ password: 'senha', code: 'code-3' });
  });

  it('mostra o limite de tentativas', async () => {
    enabled = true;
    backend.routes['POST /auth/two-factor/recovery-codes'] = () => ({ status: 429 });
    const wrapper = mount(TwoFactor);
    await see(wrapper, 'is on');

    await button(wrapper, 'New recovery codes').trigger('click');
    await wrapper.find('#two-factor-password').setValue('senha');
    await wrapper.find('#two-factor-code').setValue('123456');
    await wrapper.find('form').trigger('submit');

    await see(wrapper, 'Too many attempts');
  });
});
