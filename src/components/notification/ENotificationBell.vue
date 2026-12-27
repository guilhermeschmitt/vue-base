<script setup>
import { computed, nextTick, onBeforeUnmount, reactive, ref, useId, watch } from 'vue';
import { RouterLink, useRouter } from 'vue-router';
import Core from '../../Core';
import EIcon from '../icon/EIcon.vue';
import EButton from '../button/EButton.vue';
import EEmptyState from '../panel/EEmptyState.vue';
import ESkeleton from '../panel/ESkeleton.vue';
import ENotificationItem from './ENotificationItem.vue';
import { unreadBadge, useNotifications } from '../../composables/notifications';
import { useAppInfo } from '../../composables/appInfo';
import { useEventStream } from '../../composables/eventStream';

/**
 * ENotificationBell — sino da caixa de notificações, na linha do perfil do `ESidebarMenu` (só aparece com
 * `Core.init(..., { notifications: { baseURL, route } })`). A bolinha mostra as não lidas ("99+" acima de 99) e
 * atualiza sozinha pelo SSE da caixa. Clicar abre um painel ao lado do menu com as 5 mais recentes: as não lidas
 * aparecem destacadas e já ficam lidas (vistas = lidas) — o destaque fica até fechar; "Mark all as read" marca o
 * resto; com mais de 5 no total, "View all notifications" leva pra `route` (a tela de todas, da app). Clicar numa
 * notificação com ação navega pra ela e fecha. Fecha com Esc (o foco volta pro sino) ou clicando fora.
 *
 * `compact`: o menu está recolhido — vira um botão pequeno sobre o canto do avatar.
 */
const props = defineProps({
  compact: {
    type: Boolean,
    default: false,
  },
});

const LATEST = 5;
const router = useRouter();
const notifications = useNotifications();
const { state } = notifications;
const { appInfo } = useAppInfo();
const panelId = useId();
const titleId = useId();

const open = ref(false);
const loading = ref(false);
const failed = ref(false);
const markingAll = ref(false);
const trigger = ref(null);
const panel = ref(null);
const position = reactive({});
// Não lidas quando apareceram nesta abertura: continuam destacadas até fechar, mesmo já marcadas como lidas.
const freshIds = ref(new Set());
const announcement = ref('');

const badge = computed(() => unreadBadge(state.unread));
const buttonLabel = computed(() => (state.unread ? `Notifications, ${state.unread} unread` : 'Notifications'));
const listRoute = computed(() => Core.options?.notifications?.route);
const showViewAll = computed(() => state.total > LATEST && !!listRoute.value && router.hasRoute(listRoute.value));
const showPreferences = computed(
  () => notifications.canSetPreferences(appInfo.user) && router.hasRoute('base.settings'),
);

useEventStream(() => notifications.service().eventsUrl(), {
  onOpen: () => notifications.refresh().catch(() => {}),
  onEvent: ({ event, data }) => {
    if (event !== 'inbox') return;
    notifications.applyEvent(data);
    if (data?.arrived)
      notifications
        .refresh()
        .then((summary) => {
          const newest = summary.latest.find((item) => !item.read);
          if (newest) announcement.value = `New notification: ${newest.title}`;
        })
        .catch(() => {});
  },
});

async function toggle() {
  if (open.value) close(true);
  else await show();
}

async function show() {
  open.value = true;
  freshIds.value = new Set();
  failed.value = false;
  loading.value = true;
  await nextTick();
  place();
  panel.value?.focus();
  document.addEventListener('pointerdown', onOutside, true);
  window.addEventListener('resize', place);
  try {
    await notifications.refresh();
  } catch {
    failed.value = true;
  } finally {
    loading.value = false;
  }
  await nextTick();
  place();
}

function close(returnFocus = false) {
  if (!open.value) return;
  open.value = false;
  document.removeEventListener('pointerdown', onOutside, true);
  window.removeEventListener('resize', place);
  if (returnFocus) trigger.value?.focus();
}

// Enquanto aberto, toda não lida que aparece (ao abrir ou chegando pelo SSE) vira "vista": destaca e marca lida.
function markVisible() {
  if (!open.value || loading.value) return;
  const unseen = state.latest.filter((item) => !item.read && !freshIds.value.has(item.id)).map((item) => item.id);
  if (!unseen.length) return;
  freshIds.value = new Set([...freshIds.value, ...unseen]);
  notifications.markSeen(unseen).catch(() => {});
}
watch(() => state.latest, markVisible);
watch(loading, markVisible);

async function markAll() {
  markingAll.value = true;
  try {
    await notifications.markAllRead();
  } catch {
    // A bolinha fica como estava; o próximo evento/abertura corrige.
  } finally {
    markingAll.value = false;
  }
}

function onOutside(event) {
  if (panel.value?.contains(event.target) || trigger.value?.contains(event.target)) return;
  close();
}

// Ao lado do menu, na altura do sino (sem passar do fim da tela); estreito, ocupa a largura toda no topo.
function place() {
  if (!trigger.value) return;
  const margin = 8;
  for (const key of Object.keys(position)) delete position[key];
  if (window.innerWidth < 640) {
    Object.assign(position, { top: `${margin}px`, left: `${margin}px`, right: `${margin}px` });
    return;
  }
  const bell = trigger.value.getBoundingClientRect();
  const rail = trigger.value.closest('.e-sidebar')?.getBoundingClientRect();
  const height = panel.value?.offsetHeight ?? 0;
  const top = Math.max(margin, Math.min(bell.top, window.innerHeight - height - margin));
  Object.assign(position, { top: `${top}px`, left: `${(rail?.right ?? bell.right) + margin}px` });
}

onBeforeUnmount(() => close());
</script>

<template>
  <div class="e-bell" :class="{ 'e-bell--compact': props.compact }">
    <button
      ref="trigger"
      type="button"
      class="e-bell__button"
      :aria-label="buttonLabel"
      aria-haspopup="dialog"
      :aria-expanded="open"
      :aria-controls="open ? panelId : undefined"
      @click="toggle"
    >
      <EIcon icon="notifications" :size="props.compact ? 'small' : 'medium'" />
      <span v-if="badge" class="e-bell__badge" aria-hidden="true">{{ badge }}</span>
    </button>
    <span class="e-bell__live" aria-live="polite">{{ announcement }}</span>

    <Teleport to="body">
      <section
        v-if="open"
        :id="panelId"
        ref="panel"
        class="e-bell__panel"
        role="dialog"
        :aria-labelledby="titleId"
        tabindex="-1"
        :style="position"
        @keydown.esc.stop="close(true)"
      >
        <header class="e-bell__head">
          <h2 :id="titleId" class="e-bell__title">Notifications</h2>
          <EButton
            label="Mark all as read"
            type="secondary"
            size="small"
            ghost
            :disabled="!state.unread"
            :loading="markingAll"
            @click="markAll"
          />
        </header>

        <div v-if="loading && !state.loaded" class="e-bell__skeleton" aria-busy="true">
          <ESkeleton v-for="index in 3" :key="index" height="3rem" />
        </div>
        <EEmptyState
          v-else-if="failed && !state.latest.length"
          icon="cloud_off"
          title="Notifications are unavailable"
          description="Check your connection and open the bell again."
        />
        <ul v-else-if="state.latest.length" class="e-bell__list">
          <ENotificationItem
            v-for="item in state.latest"
            :key="item.id"
            :notification="item"
            :fresh="freshIds.has(item.id)"
            @open="close()"
          />
        </ul>
        <EEmptyState
          v-else
          icon="notifications_off"
          title="No notifications yet"
          description="New tasks, comments and deadlines will show up here."
        />

        <footer v-if="showViewAll || showPreferences" class="e-bell__foot">
          <RouterLink v-if="showViewAll" :to="{ name: listRoute }" class="e-bell__all" @click="close()">
            View all notifications
          </RouterLink>
          <RouterLink
            v-if="showPreferences"
            :to="{ name: 'base.settings', query: { tab: 'notifications' } }"
            class="e-bell__all"
            @click="close()"
          >
            Preferences
          </RouterLink>
        </footer>
      </section>
    </Teleport>
  </div>
</template>

<style scoped>
.e-bell {
  position: relative;
  flex: 0 0 auto;
}

.e-bell__button {
  position: relative;
  display: grid;
  place-items: center;
  width: 2.5rem;
  height: 2.5rem;
  border: 0;
  border-radius: var(--e-radius-full);
  background: transparent;
  color: var(--e-color-text-secondary);
  cursor: pointer;
  transition:
    background var(--e-transition-fast),
    color var(--e-transition-fast);
}

.e-bell__button:hover,
.e-bell__button[aria-expanded='true'] {
  background: var(--e-color-surface-hover);
  color: var(--e-color-text);
}

.e-bell__button:focus-visible {
  outline: 2px solid var(--e-color-primary);
  outline-offset: 2px;
}

/* Não lidas: vermelho escuro nos dois temas (texto branco legível), com um anel da cor do menu separando do ícone. */
.e-bell__badge {
  position: absolute;
  top: 0.125rem;
  right: 0;
  min-width: 1.125rem;
  height: 1.125rem;
  padding: 0 0.3rem;
  border: 2px solid var(--e-color-surface-raised, var(--e-color-surface));
  border-radius: var(--e-radius-full);
  background: var(--e-color-danger-border);
  color: #fff;
  font-size: 0.6875rem;
  font-weight: var(--e-font-weight-semibold);
  font-variant-numeric: tabular-nums;
  line-height: 0.875rem;
  text-align: center;
  box-sizing: border-box;
}

.e-bell--compact .e-bell__button {
  width: 1.75rem;
  height: 1.75rem;
  background: var(--e-color-surface-raised, var(--e-color-surface));
  box-shadow: var(--e-shadow-sm);
}

.e-bell--compact .e-bell__badge {
  top: -0.375rem;
  right: -0.375rem;
}

.e-bell__live {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}

.e-bell__panel {
  position: fixed;
  z-index: var(--e-z-popover);
  display: flex;
  flex-direction: column;
  width: min(24rem, calc(100vw - 1rem));
  max-height: min(36rem, calc(100vh - 1rem));
  overflow: hidden;
  border: 1px solid var(--e-color-border);
  border-radius: var(--e-radius-lg);
  background: var(--e-color-surface-raised, var(--e-color-surface));
  box-shadow: var(--e-shadow-lg);
  animation: e-bell-in var(--e-transition-fast) ease-out;
}

.e-bell__panel:focus {
  outline: none;
}

@keyframes e-bell-in {
  from {
    opacity: 0;
    transform: translateX(-6px);
  }
}

@media (prefers-reduced-motion: reduce) {
  .e-bell__panel {
    animation: none;
  }
}

.e-bell__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--e-space-3);
  padding: var(--e-space-3) var(--e-space-3) var(--e-space-3) var(--e-space-4);
  border-bottom: 1px solid var(--e-color-border);
}

.e-bell__title {
  margin: 0;
  font-size: var(--e-font-size-base, 1rem);
  font-weight: var(--e-font-weight-semibold);
}

.e-bell__list {
  flex: 1 1 auto;
  margin: 0;
  padding: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
}

.e-bell__list > :deep(li + li) {
  border-top: 1px solid var(--e-color-border);
}

.e-bell__skeleton {
  display: flex;
  flex-direction: column;
  gap: var(--e-space-3);
  padding: var(--e-space-4);
}

.e-bell__foot {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  border-top: 1px solid var(--e-color-border);
}

.e-bell__all {
  display: block;
  padding: var(--e-space-3) var(--e-space-4);
  color: var(--e-color-primary);
  font-size: var(--e-font-size-sm);
  font-weight: var(--e-font-weight-semibold);
  text-align: center;
  text-decoration: none;
}

.e-bell__all:hover {
  background: var(--e-color-surface-hover);
}

.e-bell__all:focus-visible {
  outline: 2px solid var(--e-color-primary);
  outline-offset: -2px;
}
</style>
