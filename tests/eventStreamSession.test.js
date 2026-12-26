import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { effectScope, h } from 'vue';
import { flushPromises, shallowMount } from '@vue/test-utils';
import { createMemoryHistory, createRouter } from 'vue-router';
import Core from '../src/Core';
import AuthService from '../src/services/AuthService';
import { useEventStream } from '../src/composables/eventStream';
import ELayout from '../src/components/layout/ELayout.vue';
import ELayoutAuthenticated from '../src/components/layout/ELayoutAuthenticated.vue';
import ELayoutPublic from '../src/components/layout/ELayoutPublic.vue';
import { API_URL, createFakeBackend } from './support/fakeBackend';

const EVENTS_URL = `${API_URL}/inbox/events`;

let backend;
let streams;
let scope;

// Stream que fica aberto até o `AbortController` de quem conectou abortar, como um SSE de verdade.
function fakeFetch() {
  return vi.fn(async (url, { headers, signal }) => {
    const stream = { url, headers, signal };
    streams.push(stream);
    const body = new ReadableStream({
      start(controller) {
        signal.addEventListener('abort', () => controller.error(new DOMException('Aborted', 'AbortError')));
      },
    });
    return { status: 200, ok: true, body };
  });
}

function connect(options) {
  return scope.run(() => useEventStream(EVENTS_URL, options));
}

beforeEach(() => {
  localStorage.clear();
  backend = createFakeBackend();
  backend.routes['POST /auth/login'] = () => ({ status: 200, data: backend.issueTokens() });
  Core._baseURL = API_URL;
  Core._auth = new AuthService();
  streams = [];
  scope = effectScope();
  vi.stubGlobal('location', { href: '/', reload: vi.fn() });
  vi.stubGlobal('fetch', fakeFetch());
});

afterEach(() => {
  scope.stop();
  Core._auth = undefined;
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('useEventStream e a sessão', () => {
  it('sem access token não faz requisição nenhuma, nem depois das esperas de reconexão', async () => {
    vi.useFakeTimers();

    const { connected } = connect();
    await vi.advanceTimersByTimeAsync(120000);

    expect(fetch).not.toHaveBeenCalled();
    expect(backend.requests).toHaveLength(0);
    expect(connected.value).toBe(false);
  });

  it('já montado, conecta no login, desconecta no logout e conecta de novo no login seguinte', async () => {
    const { connected } = connect();

    await Core.auth.login('ana@test.dev', 'senha');
    await flushPromises();

    expect(streams).toHaveLength(1);
    expect(streams[0].headers.Authorization).toBe(`Bearer ${Core.auth.accessToken}`);
    expect(connected.value).toBe(true);

    await Core.auth.logout();
    await flushPromises();

    expect(streams[0].signal.aborted).toBe(true);
    expect(streams).toHaveLength(1);
    expect(connected.value).toBe(false);

    await Core.auth.login('ana@test.dev', 'senha');
    await flushPromises();

    expect(streams).toHaveLength(2);
    expect(connected.value).toBe(true);
  });

  it('renovar o token não derruba o stream aberto', async () => {
    await Core.auth.login('ana@test.dev', 'senha');
    connect();
    await flushPromises();

    await Core.auth.refreshToken();
    await flushPromises();

    expect(streams).toHaveLength(1);
    expect(streams[0].signal.aborted).toBe(false);
  });

  it('depois de `stop()`, um login não reconecta', async () => {
    const { stop } = connect();
    stop();

    await Core.auth.login('ana@test.dev', 'senha');
    await flushPromises();

    expect(fetch).not.toHaveBeenCalled();
  });
});

describe('ELayout antes da primeira navegação', () => {
  it('não monta layout nenhum até o router resolver a rota', async () => {
    const view = { render: () => h('div') };
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/login', component: view, meta: { public: true } }],
    });
    // Sem `app.use(router)` disparar a navegação inicial (no jsdom o history de memória não navega sozinho).
    const wrapper = shallowMount(ELayout, { global: { plugins: [router] } });

    expect(wrapper.findComponent(ELayoutAuthenticated).exists()).toBe(false);

    await router.push('/login');
    await flushPromises();

    expect(wrapper.findComponent(ELayoutAuthenticated).exists()).toBe(false);
    expect(wrapper.findComponent(ELayoutPublic).exists()).toBe(true);
  });
});
