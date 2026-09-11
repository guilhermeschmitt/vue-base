<script setup>
import { computed } from 'vue';
import EButton from './EButton.vue';
import { useModal } from '../../composables/modal';
// import { usePermission } from '../../composables/permission';

/**
 * EDeleteButton — botão de ação "excluir" para linhas de tabela (ver
 * `ETable.vue`). Ao clicar, abre um modal de confirmação (`useModal().onDelete()`
 * — mesmo componente/composable usados em qualquer outra confirmação
 * destrutiva da lib) e só emite `confirm` (com `id`) se o usuário confirmar.
 * Quem usa decide o que fazer no `confirm` (tipicamente chamar
 * `service.deleteRecord(id)` e recarregar a coleção — é isso que o `ETable`
 * já faz sozinho quando `EDeleteButton` é o botão padrão da coluna de ações).
 *
 * `permission` aceita um booleano já resolvido (mesmo padrão do
 * `createPermission` do `EHeader`) ou uma permissão por chave (string/array),
 * checada via `usePermission().hasPermission(...)`.
 *
 * TEMPORARIAMENTE DESLIGADO: ainda não existe back-end de autenticação/
 * permissões, então a checagem via `usePermission()` está comentada — o
 * botão nunca fica desabilitado por `permission`, só por `disabled`.
 * Reative removendo os comentários abaixo quando o back-end existir.
 *
 * @example
 * <EDeleteButton :id="item.id" permission="DELETE_USER" @confirm="onDeleteRecord" />
 */
const props = defineProps({
  /** Id do registro, repassado no evento `confirm`. */
  id: {
    type: [String, Number],
    required: true,
  },

  /** Título do modal de confirmação. */
  confirmTitle: {
    type: String,
    default: 'Excluir registro?',
  },

  /** Mensagem do modal de confirmação. */
  confirmMessage: {
    type: String,
    default: 'Essa ação não pode ser desfeita.',
  },

  /** Permissão pra usar o botão — booleano já resolvido, ou uma chave (string/array) checada via `usePermission()`. Quando resolve pra `false`, fica desabilitado. */
  permission: {
    type: [Boolean, String, Array],
    default: true,
  },

  /** Desabilita o botão por qualquer outro motivo (ex.: regra de negócio da linha). */
  disabled: {
    type: Boolean,
    default: false,
  },

  /** Texto exibido (via `title` nativo) quando o botão está desabilitado. */
  disabledReason: {
    type: String,
    default: '',
  },
});

/** Emitido com `id` depois que o usuário confirma a exclusão no modal. */
const emit = defineEmits(['confirm']);

const modal = useModal();
// const { hasPermission } = usePermission();
const isDisabled = computed(() => props.disabled /* || !hasPermission(props.permission) */);

function handleClick() {
  modal.onDelete({
    title: props.confirmTitle,
    message: props.confirmMessage,
    confirmButtonLabel: 'Excluir',
    onConfirm: () => emit('confirm', props.id),
  });
}
</script>

<template>
  <EButton
    icon="delete"
    type="danger"
    label="Excluir"
    ghost
    rounded
    :disabled="isDisabled"
    :title="isDisabled ? disabledReason : undefined"
    @click="handleClick"
  />
</template>
