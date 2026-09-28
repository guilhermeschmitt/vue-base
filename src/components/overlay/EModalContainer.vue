<script setup>
import EModal from './EModal.vue';
import { useModal } from '../../composables/modal';

/**
 * EModalContainer — renderiza o modal aberto imperativamente via
 * `useModal()` (onConfirm/onDelete/onSuccess). Precisa ser colocado **uma
 * única vez** em algum lugar da app hospedeira (ex.: perto da raiz do
 * `App.vue`) — sem isso, `useModal()` funciona (guarda o estado) mas não
 * tem onde renderizar, então nada aparece na tela.
 *
 * @example
 * <!-- App.vue da app hospedeira -->
 * <template>
 *   <RouterView />
 *   <EModalContainer />
 * </template>
 */
const { modalState, handleConfirm, handleCancel } = useModal();
</script>

<template>
  <EModal
    v-model:visible="modalState.visible"
    :type="modalState.type"
    :title="modalState.title"
    :message="modalState.message"
    :show-footer="modalState.showFooter"
    :show-cancel-button="modalState.showCancelButton"
    :show-confirm-button="modalState.showConfirmButton"
    :cancel-button-label="modalState.cancelButtonLabel"
    :confirm-button-label="modalState.confirmButtonLabel"
    :closable="modalState.closable"
    :draggable="modalState.draggable"
    :size="modalState.size"
    :loading="modalState.loading"
    :blurred="modalState.blurred"
    @confirm="handleConfirm"
    @cancel="handleCancel"
    @close="handleCancel"
  />
</template>
