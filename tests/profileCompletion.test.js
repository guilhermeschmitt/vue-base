import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import Core from '../src/Core';
import AuthService from '../src/services/AuthService';
import ProfileCompletion from '../src/views/settings/ProfileCompletion.vue';
import { useAppInfo } from '../src/composables/appInfo';
import { API_URL, createFakeBackend } from './support/fakeBackend';

const wait = () => new Promise((resolve) => setTimeout(resolve, 5));
let backend;

beforeEach(async () => {
  localStorage.clear();
  backend = createFakeBackend();
  const me = { name: 'Ana', email: 'ana@test.dev', document: null, pending: ['document'] };
  backend.routes['GET /auth/me'] = () => ({ status: 200, data: me });
  backend.routes['PUT /auth/me/profile'] = ({ body }) => ({ status: 200, data: { ...me, ...body, pending: [] } });
  Core._baseURL = API_URL;
  const tokens = backend.issueTokens();
  localStorage.setItem('e-auth-access-token', tokens.accessToken);
  localStorage.setItem('e-auth-expires-at', String(Date.now() + 900000));
  localStorage.setItem('e-auth-refresh-token', tokens.refreshToken);
  Core._auth = new AuthService();
  await wait();
  await flushPromises();
});

afterEach(() => {
  Core._auth = undefined;
  vi.unstubAllGlobals();
});

describe('completar o próprio cadastro', () => {
  it('só envia o CPF válido e some depois de gravado', async () => {
    const view = mount(ProfileCompletion);
    const input = view.find('input');

    await input.setValue('11111111111');
    await view.find('form').trigger('submit');
    expect(view.text()).toContain('Invalid CPF.');
    expect(backend.calls('PUT /auth/me/profile')).toHaveLength(0);

    await input.setValue('52998224725');
    await view.find('form').trigger('submit');
    await vi.waitFor(() => expect(useAppInfo().appInfo.user.pending).toEqual([]));
    await flushPromises();

    expect(backend.calls('PUT /auth/me/profile')[0].body).toEqual({
      name: 'Ana',
      document: '52998224725',
      email: 'ana@test.dev',
    });
    expect(view.find('form').exists()).toBe(false);
  });
});
