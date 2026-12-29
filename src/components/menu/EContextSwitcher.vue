<script setup>
import { computed, ref } from 'vue';
import Core from '../../Core';
import { useAppInfo } from '../../composables/appInfo';
import { useToast } from '../../composables/toast';
import EActionMenu from '../overlay/EActionMenu.vue';
import { apiErrorMessage } from '../../utils/apiErrorMessage';

/**
 * EContextSwitcher — troca o contexto da sessão: cliente e se é como equipe ("Work") ou como membro ("Member").
 * Só aparece com mais de um contexto (`appInfo.user.contexts`, preenchido pelo `AuthService`). Escolher um
 * chama `Core.auth.switchContext`, que recarrega a app na raiz. Já vem dentro do `ESidebarMenu`.
 *
 * @example
 * <EContextSwitcher />
 * <EContextSwitcher compact />
 */
defineProps({
  /** Só o ícone, sem o nome do contexto atual (menu recolhido). */
  compact: {
    type: Boolean,
    default: false,
  },
});

const KIND_LABELS = { WORK: 'Work', MEMBER: 'Member' };
const KIND_ICONS = { WORK: 'work', MEMBER: 'person' };

const { appInfo } = useAppInfo();
const toast = useToast();
const switching = ref(false);

const contexts = computed(() => appInfo.user?.contexts ?? []);
const current = computed(() => contexts.value.find((context) => context.current));

const describe = (context) => `${context.clientName} · ${KIND_LABELS[context.kind]}`;

async function select(context) {
  switching.value = true;
  try {
    await Core.auth.switchContext(context);
  } catch (error) {
    switching.value = false;
    toast.error(apiErrorMessage(error, 'Could not switch context.'));
  }
}

const items = computed(() =>
  contexts.value.map((context) => ({
    label: describe(context),
    icon: context.current ? 'check' : KIND_ICONS[context.kind],
    disabled: context.current,
    onClick: () => select(context),
  })),
);
</script>

<template>
  <div v-if="contexts.length > 1" class="e-context-switcher" :class="{ 'e-context-switcher--compact': compact }">
    <EActionMenu
      :items="items"
      title="Switch context"
      label="Switch context"
      icon="swap_horiz"
      :button-label="compact ? '' : current ? describe(current) : 'Switch context'"
      :button-icon="current ? KIND_ICONS[current.kind] : ''"
      :disabled="switching"
    />
  </div>
</template>

<style lang="scss" scoped>
.e-context-switcher {
  display: flex;
  min-width: 0;

  // O nome do cliente pode ser maior que o menu: corta com reticências.
  :deep(.e-action-menu),
  :deep(.e-action-menu > button) {
    min-width: 0;
    max-width: 100%;
    flex: 1 1 auto;
  }

  :deep(.e-action-menu > button span) {
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }
}

.e-context-switcher--compact {
  justify-content: center;

  :deep(.e-action-menu),
  :deep(.e-action-menu > button) {
    flex: 0 0 auto;
  }
}
</style>
