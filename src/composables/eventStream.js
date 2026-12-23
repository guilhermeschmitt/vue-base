import { getCurrentScope, onScopeDispose, readonly, ref } from 'vue';
import Core from '../Core';

/**
 * Assina um endpoint de Server-Sent Events autenticado. O `EventSource` nativo
 * não manda header, então a conexão é um `fetch` com `Authorization: Bearer`
 * (mesma sessão do `Core.auth` que o `HttpRequest` usa — renova o token antes
 * se já estiver vencendo e tenta uma renovação num 401), lido como stream e
 * quebrado em eventos no formato SSE (`event:`/`data:`, comentários ignorados).
 *
 * Reconecta sozinho quando a conexão cai ou o servidor encerra (espera
 * `retryDelay`, dobrando a cada falha seguida até `maxRetryDelay`), e fecha ao
 * desmontar o componente (ou o escopo) que chamou.
 *
 * `onEvent({ event, data })`: `event` é o nome (`"message"` sem nome) e
 * `data` o JSON já convertido (ou o texto, se não for JSON).
 *
 * @example
 * const { connected } = useEventStream(() => service.eventsUrl(), {
 *   onEvent: ({ event, data }) => event === "tasks" && reload(data.columns),
 * });
 */
export function useEventStream(
  url,
  { onEvent, onOpen, retryDelay = 3000, maxRetryDelay = 30000, immediate = true } = {},
) {
  const connected = ref(false);

  let controller = null;
  let timer = null;
  let running = false;
  let failures = 0;
  // A última tentativa tomou 401: a próxima renova o token antes.
  let refreshNext = false;

  async function connect() {
    controller = new AbortController();
    const retriedAuth = refreshNext;
    refreshNext = false;
    try {
      const response = await open(controller.signal, retriedAuth);
      if (response.status === 401) {
        refreshNext = true;
        throw new Error('Unauthorized');
      }
      if (!response.ok || !response.body) throw new Error(`HTTP ${response.status}`);
      connected.value = true;
      failures = 0;
      onOpen?.();
      await read(response.body);
    } catch {
      // Conexão caiu/fechou: segue pro reconectar (abaixo), a não ser que tenha sido `stop()`.
    }
    connected.value = false;
    if (!running) return;
    // 401 mesmo com o token recém-renovado: não insiste (sessão perdida — um refresh que falha já manda pro login).
    if (refreshNext && retriedAuth) return stop();
    failures += 1;
    timer = setTimeout(connect, Math.min(retryDelay * 2 ** (failures - 1), maxRetryDelay));
  }

  async function open(signal, forceRefresh) {
    const auth = Core.auth;
    if (auth && (forceRefresh || auth.mustRefreshToken())) await auth.refreshToken();
    const headers = { Accept: 'text/event-stream' };
    if (auth?.accessToken) headers.Authorization = `Bearer ${auth.accessToken}`;
    return fetch(typeof url === 'function' ? url() : url, { headers, signal, cache: 'no-store' });
  }

  async function read(body) {
    const reader = body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    for (;;) {
      const { value, done } = await reader.read();
      if (done) return;
      buffer += decoder.decode(value, { stream: true });
      const blocks = buffer.split(/\r?\n\r?\n/);
      buffer = blocks.pop();
      blocks.forEach(dispatch);
    }
  }

  function dispatch(block) {
    let event = 'message';
    const data = [];
    for (const line of block.split(/\r?\n/)) {
      if (!line || line.startsWith(':')) continue;
      const separator = line.indexOf(':');
      const field = separator === -1 ? line : line.slice(0, separator);
      const value = separator === -1 ? '' : line.slice(separator + 1).replace(/^ /, '');
      if (field === 'event') event = value;
      else if (field === 'data') data.push(value);
    }
    if (!data.length) return;
    const text = data.join('\n');
    let parsed = text;
    try {
      parsed = JSON.parse(text);
    } catch {
      // Não é JSON: entrega o texto.
    }
    onEvent?.({ event, data: parsed });
  }

  function start() {
    if (running) return;
    running = true;
    failures = 0;
    connect();
  }

  function stop() {
    running = false;
    clearTimeout(timer);
    controller?.abort();
    connected.value = false;
  }

  if (immediate) start();
  if (getCurrentScope()) onScopeDispose(stop);

  return { connected: readonly(connected), start, stop };
}
