<script setup>
import { onMounted, ref } from 'vue';
import Core from '../../Core';
import { useModal } from '../../composables/modal';
import { useToast } from '../../composables/toast';
import { formatDateTime } from '../../utils/dateTimeFormatter';
import { describeUserAgent } from '../../utils/userAgent';
import ECard from '../../components/panel/ECard.vue';
import ECallout from '../../components/panel/ECallout.vue';
import EEmptyState from '../../components/panel/EEmptyState.vue';
import EButton from '../../components/button/EButton.vue';

/** ActiveSessions — aba "Sessions" da área da conta: dispositivos com sessão aberta e como encerrá-los. */
const modal = useModal();
const toast = useToast();

const sessions = ref([]);
const loading = ref(true);
const failed = ref(false);

async function load() {
  failed.value = false;
  try {
    sessions.value = await Core.auth.listSessions();
  } catch {
    failed.value = true;
  } finally {
    loading.value = false;
  }
}

function confirmEnd({ title, message, label, action }) {
  modal.onDelete({
    title,
    message,
    confirmButtonLabel: label,
    cancelButtonLabel: 'Cancel',
    onConfirm: async () => {
      try {
        await action();
      } catch {
        toast.error('Could not end the session. Try again.');
      }
      // Também na falha: um 404 quer dizer que a lista está velha. Sem sessão, a página já vai para o login.
      if (Core.auth.isAuthenticated) await load();
    },
  });
}

function endOne(session) {
  confirmEnd({
    title: session.current ? 'Sign out of this device?' : 'End this session?',
    message: session.current
      ? 'You will need to sign in again.'
      : `${describeUserAgent(session.userAgent)} will have to sign in again.`,
    label: 'End session',
    action: () => Core.auth.endSession(session),
  });
}

function endOthers() {
  confirmEnd({
    title: 'End other sessions?',
    message: 'Every device except this one will have to sign in again.',
    label: 'End other sessions',
    action: () => Core.auth.endOtherSessions(),
  });
}

function endAll() {
  confirmEnd({
    title: 'End all sessions?',
    message: 'Every device, including this one, will have to sign in again.',
    label: 'End all sessions',
    action: () => Core.auth.endAllSessions(),
  });
}

onMounted(load);
</script>

<template>
  <ECard :loading="loading">
    <EEmptyState
      v-if="failed"
      icon="cloud_off"
      title="Sessions are unavailable"
      description="Check your connection and try again."
    >
      <EButton label="Try again" type="secondary" @click="load" />
    </EEmptyState>

    <div v-else class="sessions">
      <ECallout type="info">
        A device you end can keep working until its current access expires (up to 15 minutes).
      </ECallout>

      <ul class="sessions__list">
        <li v-for="session in sessions" :key="session.id" class="sessions__item">
          <div class="sessions__info">
            <p class="sessions__device">
              {{ describeUserAgent(session.userAgent) }}
              <span v-if="session.current" class="sessions__current">This device</span>
            </p>
            <p class="sessions__detail">
              {{ session.ip }} · Signed in {{ formatDateTime(session.createdAt) }} · Last active
              {{ formatDateTime(session.lastUsedAt) }}
            </p>
          </div>
          <EButton
            label="End"
            type="danger"
            ghost
            size="small"
            :aria-label="`End session: ${describeUserAgent(session.userAgent)}`"
            @click="endOne(session)"
          />
        </li>
      </ul>

      <div class="sessions__actions">
        <EButton label="End other sessions" type="secondary" :disabled="sessions.length < 2" @click="endOthers" />
        <EButton label="End all sessions" type="danger" @click="endAll" />
      </div>
    </div>
  </ECard>
</template>

<style lang="scss" scoped>
.sessions {
  display: flex;
  flex-direction: column;
  gap: var(--e-space-4);
}

.sessions__list {
  margin: 0;
  padding: 0;
  list-style: none;
}

.sessions__item {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--e-space-3);
  padding: var(--e-space-3) 0;
  border-bottom: 1px solid var(--e-color-border);
}

.sessions__info {
  min-width: 0;
}

.sessions__device {
  margin: 0;
  color: var(--e-color-text);
  font-weight: var(--e-font-weight-semibold);
}

.sessions__current {
  margin-left: var(--e-space-2);
  padding: 0 var(--e-space-2);
  border: 1px solid var(--e-color-primary);
  border-radius: var(--e-radius-full);
  color: var(--e-color-primary);
  font-size: var(--e-font-size-xs);
}

.sessions__detail {
  margin: 0;
  color: var(--e-color-text-secondary);
  font-size: var(--e-font-size-sm);
  overflow-wrap: anywhere;
}

.sessions__actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: var(--e-space-3);
}
</style>
