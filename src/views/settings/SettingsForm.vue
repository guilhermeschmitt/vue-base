<script setup>
import { computed, ref, watch } from 'vue';
import Core from '../../Core';
import { useAppInfo } from '../../composables/appInfo';
import { useToast } from '../../composables/toast';
import { useModal } from '../../composables/modal';
import EHeader from '../../components/misc/EHeader.vue';
import ESubHeader from '../../components/misc/ESubHeader.vue';
import ECard from '../../components/panel/ECard.vue';
import EFileInput from '../../components/form/EFileInput.vue';
import EButton from '../../components/button/EButton.vue';

/**
 * SettingsForm — configurações do usuário logado, hoje só a foto de perfil
 * (adicionar/remover). Não usa `EForm`/`useForm` (pensados pra CRUD de um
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
    toast.success('Foto de perfil atualizada.');
  } catch (error) {
    toast.error(error.response?.data?.message || 'Não foi possível atualizar a foto de perfil.');
  } finally {
    uploadingAvatar.value = false;
    pickedAvatar.value = null;
  }
});

function confirmRemoveAvatar() {
  modal.onDelete({
    title: 'Remover foto de perfil?',
    message: 'Você pode adicionar uma nova foto quando quiser.',
    confirmButtonLabel: 'Remover',
    onConfirm: async () => {
      try {
        await Core.auth.deleteProfilePicture();
        toast.success('Foto de perfil removida.');
      } catch (error) {
        toast.error(error.response?.data?.message || 'Não foi possível remover a foto de perfil.');
      }
    },
  });
}
</script>

<template>
  <div class="settings-page">
    <EHeader title="Configurações" sub-title="Gerencie as preferências da sua conta" />

    <ECard>
      <ESubHeader title="Perfil" />

      <div class="settings-avatar">
        <EFileInput
          v-model="pickedAvatar"
          label="Foto de perfil"
          circle
          :size="96"
          accept="image/png,image/jpeg,image/webp"
          :max-size="5 * 1024 * 1024"
          :preview="currentAvatar"
          :loading="uploadingAvatar"
        />

        <div class="settings-avatar__info">
          <p class="settings-avatar__hint">JPG, PNG ou WEBP. Até 5 MB.</p>
          <EButton
            type="danger"
            ghost
            size="small"
            prepend-icon="delete"
            label="Remover foto"
            :disabled="!currentAvatar || uploadingAvatar"
            @click="confirmRemoveAvatar"
          />
        </div>
      </div>
    </ECard>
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
