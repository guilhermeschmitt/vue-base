import { reactive, readonly } from 'vue';
import Core from '../Core';
import NotificationService from '../services/NotificationService';

/** Ícone (Material Symbols) e tom de cada categoria de notificação — o painel do sino e a tela de todas usam o mesmo. */
export const NOTIFICATION_CATEGORIES = {
  TASKS: { icon: 'assignment_ind', tone: 'primary' },
  COMMENTS: { icon: 'chat', tone: 'primary' },
  STATUS: { icon: 'swap_horiz', tone: 'primary' },
  ERRORS: { icon: 'report', tone: 'danger' },
  DEADLINES: { icon: 'schedule', tone: 'warning' },
  REVIEWS: { icon: 'gavel', tone: 'primary' },
  APPROVALS: { icon: 'approval', tone: 'warning' },
  LINKS: { icon: 'link', tone: 'primary' },
  REMINDERS: { icon: 'alarm', tone: 'primary' },
  FILES: { icon: 'attach_file', tone: 'primary' },
};

/** Bolinha do sino: `"99+"` acima de 99, nada sem não lidas. */
export function unreadBadge(count) {
  if (!count) return '';
  return count > 99 ? '99+' : String(count);
}

// Estado único da caixa (singleton, mesmo padrão do useTheme/useToast): o sino do ESidebarMenu é quem conecta o
// SSE e busca o resumo; a tela de todas as notificações lê/atualiza o mesmo estado (bolinha sempre igual).
const state = reactive({
  unread: 0,
  total: 0,
  latest: [],
  loaded: false,
  // Muda a cada notificação nova que chega (SSE) — a tela de todas recarrega quando muda.
  arrivals: 0,
});

let service = null;
const api = () => (service ??= new NotificationService());

/** O sino só existe com `Core.init(..., { notifications: { baseURL, route } })`. */
function isEnabled() {
  return !!Core.options?.notifications?.baseURL;
}

/** Preferências de canais: só quem recebe notificações (o `ADMIN` global não pertence a um client). */
function canSetPreferences(user) {
  return isEnabled() && !!user?.role && user.role !== 'ADMIN';
}

async function refresh() {
  const summary = await api().getSummary();
  state.unread = summary.unread;
  state.total = summary.total;
  state.latest = summary.latest;
  state.loaded = true;
  return summary;
}

/** Marca como vistas (= lidas) as que a pessoa acabou de ver; sem id nenhum não chama a API. */
async function markSeen(ids) {
  if (!ids.length) return state.unread;
  const { unread } = await api().markSeen(ids);
  state.unread = unread;
  state.latest = state.latest.map((item) => (ids.includes(item.id) ? { ...item, read: true } : item));
  return unread;
}

async function markAllRead() {
  const { unread } = await api().markAllRead();
  state.unread = unread;
  state.latest = state.latest.map((item) => ({ ...item, read: true }));
  return unread;
}

/** Evento `inbox` do SSE: `{ unread, arrived }`. */
function applyEvent(data) {
  if (typeof data?.unread === 'number') state.unread = data.unread;
  if (data?.arrived) state.arrivals += 1;
}

/**
 * Caixa de notificações da pessoa logada (sino). `state` (só leitura): `unread`, `total`, `latest` (as 5 mais
 * recentes), `loaded` e `arrivals`. `service()` devolve o `NotificationService` (lista paginada e opções da tela de
 * todas).
 */
export function useNotifications() {
  return {
    state: readonly(state),
    isEnabled,
    canSetPreferences,
    service: api,
    refresh,
    markSeen,
    markAllRead,
    applyEvent,
  };
}
