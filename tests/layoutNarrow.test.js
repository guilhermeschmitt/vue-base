import { flushPromises, mount } from '@vue/test-utils';
import { createMemoryHistory, createRouter } from 'vue-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import '../src/Core';
import ELayoutAuthenticated from '../src/components/layout/ELayoutAuthenticated.vue';
import { useAppInfo } from '../src/composables/appInfo';

const page = { render: () => null };

async function mountLayout(narrow) {
  let onChange;
  vi.stubGlobal('matchMedia', () => ({
    matches: narrow,
    addEventListener: (_, listener) => {
      onChange = listener;
    },
    removeEventListener: () => {},
  }));
  useAppInfo().setAppInfo({
    menu: [{ label: 'Group', icon: 'folder', children: [{ label: 'Child', icon: 'group', to: 'other' }] }],
    user: { name: 'Ana' },
  });
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'home', component: page },
      { path: '/other', name: 'other', component: page },
    ],
  });
  router.push('/');
  await router.isReady();
  const wrapper = mount(ELayoutAuthenticated, { global: { plugins: [router] } });
  return { wrapper, router, resize: (matches) => onChange?.({ matches }) };
}

const collapsed = (wrapper) => wrapper.find('.e-sidebar').classes('collapsed');
const toggle = (wrapper) => wrapper.find('.collapse-btn').trigger('click');

afterEach(() => vi.unstubAllGlobals());

describe('menu em tela estreita', () => {
  it('começa recolhido e fecha ao navegar ou tocar fora', async () => {
    const { wrapper, router } = await mountLayout(true);
    expect(collapsed(wrapper)).toBe(true);

    await toggle(wrapper);
    expect(collapsed(wrapper)).toBe(false);
    await router.push('/other');
    await flushPromises();
    expect(collapsed(wrapper)).toBe(true);

    await toggle(wrapper);
    await wrapper.find('.e-layout-authenticated__backdrop').trigger('click');
    expect(collapsed(wrapper)).toBe(true);
  });

  it('tocar num grupo recolhido abre o menu', async () => {
    const { wrapper } = await mountLayout(true);

    await wrapper.find('.nav-li > button').trigger('click');

    expect(collapsed(wrapper)).toBe(false);
    expect(wrapper.find('.nav-group').isVisible()).toBe(true);
  });

  it('na tela larga segue a escolha da pessoa, mesmo depois de navegar ou passar pela estreita', async () => {
    const { wrapper, router, resize } = await mountLayout(false);
    expect(collapsed(wrapper)).toBe(false);

    await toggle(wrapper);
    await router.push('/other');
    await flushPromises();
    resize(true);
    await flushPromises();
    resize(false);
    await flushPromises();

    expect(collapsed(wrapper)).toBe(true);
    expect(wrapper.find('.e-layout-authenticated__backdrop').exists()).toBe(false);
  });
});
