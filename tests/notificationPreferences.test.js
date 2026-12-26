import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createMemoryHistory, createRouter } from 'vue-router';
import Core from '../src/Core';
import AuthService from '../src/services/AuthService';
import { useAppInfo } from '../src/composables/appInfo';
import { visiblePreferences } from '../src/utils/notificationPreferences';
import NotificationPreferences from '../src/views/settings/NotificationPreferences.vue';
import SettingsForm from '../src/views/settings/SettingsForm.vue';
import ENotificationBell from '../src/components/notification/ENotificationBell.vue';
import { API_URL, createFakeBackend } from './support/fakeBackend';

const preference = (category, products, extra = {}) => ({
  category,
  categoryLabel: category[0] + category.slice(1).toLowerCase(),
  products,
  inbox: true,
  email: false,
  requiresChannel: false,
  ...extra,
});

let backend;
let stored;

beforeEach(() => {
  localStorage.clear();
  backend = createFakeBackend();
  stored = [
    preference('TASKS', ['FLW']),
    preference('APPROVALS', ['CAL', 'FLW'], { requiresChannel: true }),
    preference('REMINDERS', ['CAL']),
    preference('LINKS', ['WRK']),
  ];
  backend.routes['GET /notification-preferences'] = () => ({ status: 200, data: { preferences: stored } });
  backend.routes['PUT /notification-preferences'] = ({ body }) => {
    stored = stored.map((item) => ({ ...item, ...body.preferences.find((sent) => sent.category === item.category) }));
    return { status: 200, data: { preferences: stored } };
  };
  backend.routes['GET /inbox/summary'] = () => ({ status: 200, data: { unread: 0, total: 0, latest: [] } });
  Core._baseURL = API_URL;
  Core._options = { notifications: { baseURL: API_URL } };
  Core._auth = new AuthService();
  useAppInfo().appInfo.user = { role: 'CLIENT_USER', products: [{ code: 'FLW' }] };
  vi.stubGlobal('fetch', vi.fn().mockReturnValue(new Promise(() => {})));
});

afterEach(() => {
  Core._auth = undefined;
  Core._options = undefined;
  document.body.innerHTML = '';
  vi.unstubAllGlobals();
});

const view = { render: () => null };

async function makeRouter(url = '/configuracoes') {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/configuracoes', name: 'base.settings', component: view }],
  });
  await router.push(url);
  return router;
}

// O back-end falso responde depois de um timer: espera o esqueleto do card sumir.
async function open() {
  const wrapper = mount(NotificationPreferences, { global: { plugins: [await makeRouter()] } });
  await vi.waitFor(() => expect(wrapper.text()).not.toBe(''));
  return wrapper;
}

const box = (wrapper, category, channel) => wrapper.find(`#preference-${category}-${channel}`);
const saveButton = (wrapper) => wrapper.findAll('button').find((button) => button.text() === 'Save');

describe('visiblePreferences', () => {
  it('mostra a agenda a todos e o resto só a quem tem o produto', () => {
    const categories = (products) => visiblePreferences(stored, products).map((item) => item.category);

    expect(categories([])).toEqual(['APPROVALS', 'REMINDERS']);
    expect(categories([{ code: 'FLW' }])).toEqual(['TASKS', 'APPROVALS', 'REMINDERS']);
    expect(categories(undefined)).toEqual(['APPROVALS', 'REMINDERS']);
  });
});

describe('tela de preferências', () => {
  it('lista as categorias da pessoa, grava só as alteradas e mantém ao recarregar', async () => {
    const wrapper = await open();

    expect(wrapper.text()).toContain('Tasks');
    expect(wrapper.text()).not.toContain('Links');
    expect(saveButton(wrapper).element.disabled).toBe(true);

    await box(wrapper, 'TASKS', 'email').trigger('change');
    await saveButton(wrapper).trigger('click');
    await vi.waitFor(() => expect(saveButton(wrapper).text()).toBe('Save'));
    await vi.waitFor(() => expect(saveButton(wrapper).element.disabled).toBe(true));

    expect(backend.calls('PUT /notification-preferences')[0].body).toEqual({
      preferences: [{ category: 'TASKS', inbox: true, email: true }],
    });
    expect(saveButton(wrapper).element.disabled).toBe(true);

    wrapper.unmount();
    expect(box(await open(), 'TASKS', 'email').element.checked).toBe(true);
  });

  it('não deixa gravar uma categoria obrigatória sem canal nenhum', async () => {
    const wrapper = await open();

    await box(wrapper, 'APPROVALS', 'inbox').trigger('change');

    expect(wrapper.text()).toContain('Keep at least one channel on.');
    expect(saveButton(wrapper).element.disabled).toBe(true);
  });

  it('avisa quando não carrega e tenta de novo', async () => {
    const load = backend.routes['GET /notification-preferences'];
    backend.routes['GET /notification-preferences'] = () => ({ status: 500 });
    const wrapper = await open();
    expect(wrapper.text()).toContain('Preferences are unavailable');

    backend.routes['GET /notification-preferences'] = load;
    await wrapper
      .findAll('button')
      .find((button) => button.text() === 'Try again')
      .trigger('click');

    await vi.waitFor(() => expect(box(wrapper, 'TASKS', 'inbox').exists()).toBe(true));
  });
});

describe('acesso às preferências', () => {
  const tabs = async (role) => {
    useAppInfo().appInfo.user = { role, products: [] };
    const wrapper = mount(SettingsForm, { global: { plugins: [await makeRouter()] } });
    return wrapper.findAll('[role="tab"]').map((tab) => tab.text());
  };

  it('a área da conta tem a aba, menos para o ADMIN', async () => {
    expect(await tabs('USER')).toEqual(['Profile', 'Notifications', 'Sessions', 'Security']);
    expect(await tabs('ADMIN')).toEqual(['Profile', 'Sessions', 'Security']);
  });

  it('o painel do sino leva à aba, menos para o ADMIN', async () => {
    const link = async (role) => {
      useAppInfo().appInfo.user = { role, products: [] };
      const router = await makeRouter();
      const wrapper = mount(ENotificationBell, { global: { plugins: [router] } });
      await wrapper.find('.e-bell__button').trigger('click');
      await flushPromises();
      const found = document.body.querySelector('a[href="/configuracoes?tab=notifications"]');
      wrapper.unmount();
      return found;
    };

    expect((await link('USER'))?.textContent).toContain('Preferences');
    expect(await link('ADMIN')).toBeNull();
  });
});
