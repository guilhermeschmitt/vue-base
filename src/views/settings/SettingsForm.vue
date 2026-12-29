<script setup>
import { computed, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import Core from '../../Core';
import { useAppInfo } from '../../composables/appInfo';
import { useToast } from '../../composables/toast';
import { useModal } from '../../composables/modal';
import EHeader from '../../components/misc/EHeader.vue';
import ECard from '../../components/panel/ECard.vue';
import ETabs from '../../components/panel/ETabs.vue';
import NotificationPreferences from './NotificationPreferences.vue';
import ActiveSessions from './ActiveSessions.vue';
import TwoFactor from './TwoFactor.vue';
import ProfileCompletion from './ProfileCompletion.vue';
import { useNotifications } from '../../composables/notifications';
import EFileInput from '../../components/form/EFileInput.vue';
import EButton from '../../components/button/EButton.vue';

/**
 * SettingsForm — área da conta do usuário logado, em abas (a aba fica na URL,
 * `?tab=`): "Profile" (foto de perfil) e "Notifications" (canais por categoria,
 * `NotificationPreferences.vue`; some sem sino ligado e para o `ADMIN`) e
 * "Sessions" (`ActiveSessions.vue`) e "Security" (`TwoFactor.vue`).
 * Assunto novo da conta entra como mais uma aba. A foto não usa `EForm`/`useForm` (pensados pra CRUD de um
 * registro via `service`/rota com `state` INSERT/EDIT/VIEW) — aqui não há
 * "salvar": escolher um arquivo já dispara o upload (`Core.auth.
 * uploadProfilePicture`) na hora, sem passo de confirmação separado.
 *
 * A foto em si vem de `appInfo.user.avatar` (`useAppInfo()`, sincronizada
 * pelo `AuthService` a partir de `GET /api/auth/me/profile-picture` — ver
 * `AuthService._syncAvatarFromApi`) — é a mesma fonte que o `ESidebarMenu`
 * já usa pro avatar do perfil, então trocar a foto aqui já reflete lá
 * sozinho, sem nenhum código a mais.
 */
const { appInfo } = useAppInfo();
const toast = useToast();
const modal = useModal();
const route = useRoute();
const router = useRouter();
const notifications = useNotifications();

const tabs = computed(() => [
  { key: 'profile', label: 'Profile' },
  ...(notifications.canSetPreferences(appInfo.user) ? [{ key: 'notifications', label: 'Notifications' }] : []),
  { key: 'sessions', label: 'Sessions' },
  { key: 'security', label: 'Security' },
]);

// A primeira aba é a URL sem `tab`.
const tab = computed({
  get: () => route.query.tab ?? 'profile',
  set: (key) => {
    const query = { ...route.query, tab: key === 'profile' ? undefined : key };
    if (query.tab !== route.query.tab) router.replace({ query });
  },
});

const pickedAvatar = ref(null);
const uploadingAvatar = ref(false);

const currentAvatar = computed(() => appInfo.user?.avatar || '');

// Sem passo de "salvar" separado: escolher um arquivo já sobe ele. Ao
// terminar (sucesso ou falha), a escolha local volta a `null` — a preview
// passa a vir de `currentAvatar` de novo (o `EFileInput` já mostra o que
// está salvo via a prop `preview`).
watch(pickedAvatar, async (file) => {
  if (!file) return;

  uploadingAvatar.value = true;
  try {
    await Core.auth.uploadProfilePicture(file);
    toast.success('Profile photo updated.');
  } catch (error) {
    toast.error(error.response?.data?.message || 'Could not update your profile photo.');
  } finally {
    uploadingAvatar.value = false;
    pickedAvatar.value = null;
  }
});

function confirmRemoveAvatar() {
  modal.onDelete({
    title: 'Remove profile photo?',
    message: 'You can add a new photo whenever you want.',
    confirmButtonLabel: 'Remove',
    onConfirm: async () => {
      try {
        await Core.auth.deleteProfilePicture();
        toast.success('Profile photo removed.');
      } catch (error) {
        toast.error(error.response?.data?.message || 'Could not remove your profile photo.');
      }
    },
  });
}
</script>

<template>
  <div class="settings-page">
    <EHeader title="Settings" sub-title="Manage your account" />

    <ETabs v-model="tab" label="Account" :tabs="tabs">
      <template #profile>
        <ProfileCompletion />
        <ECard>
          <div class="settings-avatar">
            <EFileInput
              v-model="pickedAvatar"
              label="Profile photo"
              circle
              :size="96"
              accept="image/png,image/jpeg,image/webp"
              :max-size="5 * 1024 * 1024"
              :preview="currentAvatar"
              :loading="uploadingAvatar"
            />

            <div class="settings-avatar__info">
              <p class="settings-avatar__hint">JPG, PNG or WEBP. Up to 5 MB.</p>
              <EButton
                type="danger"
                ghost
                size="small"
                prepend-icon="delete"
                label="Remove photo"
                :disabled="!currentAvatar || uploadingAvatar"
                @click="confirmRemoveAvatar"
              />
            </div>
          </div>
        </ECard>
      </template>
      <template #notifications>
        <NotificationPreferences />
      </template>
      <template #sessions>
        <ActiveSessions />
      </template>
      <template #security>
        <TwoFactor />
      </template>
    </ETabs>
  </div>
</template>

<style lang="scss" scoped>
.settings-page {
  display: flex;
  flex-direction: column;
  gap: var(--e-space-6);
}

.settings-avatar {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: var(--e-space-6);
}

.settings-avatar__info {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--e-space-3);
  padding-top: var(--e-space-6);
}

.settings-avatar__hint {
  margin: 0;
  font-size: var(--e-font-size-sm);
  color: var(--e-color-text-secondary);
}
</style>
