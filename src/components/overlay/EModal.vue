<script>
// Pilha dos modais abertos (compartilhada entre as instâncias), na ordem em que abriram — o último é o de cima.
const openModals = [];

function removeOpen(key) {
  const index = openModals.indexOf(key);
  if (index !== -1) openModals.splice(index, 1);
}
</script>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import EButton from '../button/EButton.vue';
import EIcon from '../icon/EIcon.vue';

defineOptions({ inheritAttrs: false });

/**
 * EModal — diálogo modal, no mesmo modelo do Dialog do PrimeVue
 * (https://primevue.dev/dialog/). Controlado via `v-model:visible`.
 *
 * Tem três slots: `#header` (padrão: `title`), `#content` (padrão: os
 * children passados sem nome de slot, e por fim `message`) e `#footer`
 * (padrão: botões cancelar/confirmar). O `#content` ganha rolagem própria
 * automaticamente quando o conteúdo é maior que a altura disponível do
 * modal. O slot `#header-actions` põe ações ao lado do "×" (ex. excluir o
 * registro aberto num modal de edição), deixando o rodapé no padrão.
 *
 * Pra um formulário em modal, `confirm-loading` (+ `confirm-loading-label`)
 * põe o spinner no botão de confirmar e mantém o corpo à vista. Com dois
 * modais abertos (ex. a confirmação do `useModal` por cima), o último
 * aberto fica na frente e Esc fecha só ele.
 *
 * A cor do botão de confirmar segue o `type` do modal (`basic` → primary,
 * `danger` → danger, `success` → success). Em `basic`/`success`, cancelar
 * fica à esquerda e confirmar à direita (ação em destaque). Em `danger` a
 * ordem inverte — confirmar (ação principal, ex.: "Excluir") fica à
 * esquerda, e cancelar vira "Fechar" (ação secundária) à direita — a menos
 * que `cancelButtonLabel` seja passado explicitamente.
 *
 * Não fecha sozinho ao clicar em "Confirmar" (só emite `confirm` — útil
 * quando o confirmar dispara uma ação assíncrona e quem usa decide quando
 * fechar); "Cancelar", o "×" e clique fora fecham imediatamente (quando
 * `closable`).
 *
 * Veja `useModal()` (src/composables/modal.js) para abrir um modal desses
 * de forma imperativa, sem precisar declarar o componente na sua view.
 *
 * @example
 * <EModal v-model:visible="visible" title="Confirmar" @confirm="onConfirm">
 *   Tem certeza?
 * </EModal>
 */
const props = defineProps({
  /** Exibe ou não o rodapé (linha de botões). */
  showFooter: {
    type: Boolean,
    default: true,
  },

  /** Exibe o botão de cancelar. */
  showCancelButton: {
    type: Boolean,
    default: true,
  },

  /** Exibe o botão de confirmar. */
  showConfirmButton: {
    type: Boolean,
    default: true,
  },

  /** Texto do botão de cancelar. Se não for passado, usa "Cancelar" (`basic`/`success`) ou "Fechar" (`danger`). */
  cancelButtonLabel: {
    type: String,
    default: '',
  },

  /** Texto do botão de confirmar. */
  confirmButtonLabel: {
    type: String,
    default: 'Confirmar',
  },

  /** Exibe o "×" no header para fechar o modal. Também controla se clique fora/Esc fecham. */
  closable: {
    type: Boolean,
    default: true,
  },

  /** Título exibido no header (ignorado se o slot `#header` for usado). */
  title: {
    type: String,
    default: '',
  },

  /** Texto exibido no corpo (ignorado se o slot `#content` for usado). */
  message: {
    type: String,
    default: '',
  },

  /** Permite mover o modal arrastando pelo header. */
  draggable: {
    type: Boolean,
    default: false,
  },

  /**
   * Tamanho do modal.
   * @values 'small' | 'medium' | 'large' | 'full'
   */
  size: {
    type: String,
    default: 'medium',
    validator: (value) => ['small', 'medium', 'large', 'full'].includes(value),
  },

  /** Enquanto `true`, o corpo mostra um spinner no lugar do conteúdo e os botões do rodapé ficam desabilitados. */
  loading: {
    type: Boolean,
    default: false,
  },

  /**
   * Enquanto `true`, o botão de confirmar mostra o spinner (com `confirmLoadingLabel`) e cancelar fica desabilitado —
   * o corpo continua à vista (ex. gravando um formulário). Diferente de `loading`, que troca o corpo pelo spinner.
   */
  confirmLoading: {
    type: Boolean,
    default: false,
  },

  /** Texto do botão de confirmar durante o `confirmLoading` (ex. "Saving…"). */
  confirmLoadingLabel: {
    type: String,
    default: '',
  },

  /** Aplica blur no fundo por trás do modal. */
  blurred: {
    type: Boolean,
    default: false,
  },

  /**
   * Estilo semântico do modal — define a cor do botão de confirmar.
   * @values 'basic' | 'danger' | 'success'
   */
  type: {
    type: String,
    default: 'basic',
    validator: (value) => ['basic', 'danger', 'success'].includes(value),
  },
});

/** Emitido ao clicar em "Cancelar" (o modal já fecha sozinho nesse caso). */
const emit = defineEmits(['cancel', 'confirm', 'close', 'open']);

const visible = defineModel('visible', {
  type: Boolean,
  default: false,
});

const dialogRef = ref(null);
const titleId = `e-modal-title-${Math.random().toString(36).slice(2, 9)}`;

const confirmButtonType = computed(() => (props.type === 'basic' ? 'primary' : props.type));

const resolvedCancelLabel = computed(
  () => props.cancelButtonLabel || (props.type === 'danger' ? 'Fechar' : 'Cancelar'),
);

function close() {
  visible.value = false;
  emit('close');
}

function handleCancel() {
  emit('cancel');
  close();
}

function handleConfirm() {
  emit('confirm');
}

function handleOverlayClick() {
  if (props.closable) close();
}

// Esc fecha só o modal de cima (ex. a confirmação aberta por cima de um formulário em modal).
function handleKeydown(event) {
  if (event.key === 'Escape' && visible.value && props.closable && openModals.at(-1) === modalKey) close();
}

const modalKey = Symbol('e-modal');
// Quem abre depois fica na frente: o teleport põe cada modal na posição do seu componente no `body`, não na ordem
// em que abriu (ex. o `EModalContainer` do layout vem antes de um modal de tela).
const stackLevel = ref(0);
const overlayStyle = computed(() =>
  stackLevel.value ? { zIndex: `calc(var(--e-z-modal) + ${stackLevel.value})` } : undefined,
);

watch(
  visible,
  (value, previous) => {
    removeOpen(modalKey);
    if (!value) return;
    stackLevel.value = openModals.length;
    openModals.push(modalKey);
    if (previous === undefined) return; // montado já aberto: só entra na pilha (como antes, sem `open`)
    emit('open');
    resetDrag();
  },
  { immediate: true },
);

// ---- arrastar pelo header ----
const dragOffset = ref({ x: 0, y: 0 });
let dragging = false;
let dragStart = { x: 0, y: 0 };

function resetDrag() {
  dragOffset.value = { x: 0, y: 0 };
}

function onDragStart(event) {
  if (!props.draggable) return;

  dragging = true;
  dragStart = { x: event.clientX - dragOffset.value.x, y: event.clientY - dragOffset.value.y };
  document.addEventListener('mousemove', onDragMove);
  document.addEventListener('mouseup', onDragEnd);
}

function onDragMove(event) {
  if (!dragging) return;
  dragOffset.value = { x: event.clientX - dragStart.x, y: event.clientY - dragStart.y };
}

function onDragEnd() {
  dragging = false;
  document.removeEventListener('mousemove', onDragMove);
  document.removeEventListener('mouseup', onDragEnd);
}

const dragStyle = computed(() =>
  dragOffset.value.x || dragOffset.value.y
    ? { transform: `translate(${dragOffset.value.x}px, ${dragOffset.value.y}px)` }
    : undefined,
);

onMounted(() => {
  document.addEventListener('keydown', handleKeydown);
});

onBeforeUnmount(() => {
  removeOpen(modalKey);
  document.removeEventListener('keydown', handleKeydown);
  document.removeEventListener('mousemove', onDragMove);
  document.removeEventListener('mouseup', onDragEnd);
});
</script>

<template>
  <Teleport to="body">
    <Transition name="e-modal-fade">
      <div
        v-if="visible"
        class="e-modal-overlay"
        :class="{ 'e-modal-overlay--blurred': blurred }"
        :style="overlayStyle"
        @mousedown.self="handleOverlayClick"
      >
        <div
          ref="dialogRef"
          class="e-modal"
          :class="`e-modal--size-${size}`"
          :style="dragStyle"
          role="dialog"
          aria-modal="true"
          :aria-labelledby="title ? titleId : undefined"
          v-bind="$attrs"
        >
          <div class="e-modal__header" :class="{ 'e-modal__header--draggable': draggable }" @mousedown="onDragStart">
            <div class="e-modal__header-content">
              <slot name="header">
                <h2 v-if="title" :id="titleId" class="e-modal__title">{{ title }}</h2>
              </slot>
            </div>

            <div v-if="$slots['header-actions']" class="e-modal__header-actions" @mousedown.stop>
              <slot name="header-actions" />
            </div>

            <button
              v-if="closable"
              type="button"
              class="e-modal__close"
              aria-label="Fechar"
              @mousedown.stop
              @click="close"
            >
              <EIcon icon="close" size="small" />
            </button>
          </div>

          <div class="e-modal__content">
            <div v-if="loading" class="e-modal__loading">
              <EIcon icon="progress_activity" size="large" class="e-modal__loading-icon" />
            </div>

            <slot v-else name="content"
              ><slot>{{ message }}</slot></slot
            >
          </div>

          <div v-if="showFooter" class="e-modal__footer">
            <slot name="footer">
              <template v-if="type === 'danger'">
                <EButton
                  v-if="showConfirmButton"
                  :type="confirmButtonType"
                  :disabled="loading"
                  :loading="confirmLoading"
                  :loading-label="confirmLoadingLabel || confirmButtonLabel"
                  :label="confirmButtonLabel"
                  @click="handleConfirm"
                />
                <EButton
                  v-if="showCancelButton"
                  type="secondary"
                  outlined
                  :disabled="loading || confirmLoading"
                  :label="resolvedCancelLabel"
                  @click="handleCancel"
                />
              </template>

              <template v-else>
                <EButton
                  v-if="showCancelButton"
                  type="secondary"
                  outlined
                  :disabled="loading || confirmLoading"
                  :label="resolvedCancelLabel"
                  @click="handleCancel"
                />
                <EButton
                  v-if="showConfirmButton"
                  :type="confirmButtonType"
                  :disabled="loading"
                  :loading="confirmLoading"
                  :loading-label="confirmLoadingLabel || confirmButtonLabel"
                  :label="confirmButtonLabel"
                  @click="handleConfirm"
                />
              </template>
            </slot>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style lang="scss" scoped>
.e-modal-overlay {
  position: fixed;
  inset: 0;
  z-index: var(--e-z-modal);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--e-space-6);
  background: rgb(0 0 0 / 45%);
  box-sizing: border-box;

  &--blurred {
    backdrop-filter: blur(4px);
  }
}

.e-modal {
  display: flex;
  flex-direction: column;
  width: 100%;
  max-height: 100%;
  background: var(--e-color-surface);
  border-radius: var(--e-radius-lg);
  box-shadow: var(--e-shadow-lg);

  &--size-small {
    max-width: 360px;
  }

  &--size-medium {
    max-width: 560px;
  }

  &--size-large {
    max-width: 860px;
  }

  &--size-full {
    max-width: 100%;
    width: 100%;
    height: 100%;
  }
}

.e-modal__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--e-space-4);
  padding: var(--e-space-5) var(--e-space-6);
  border-bottom: 1px solid var(--e-color-border);

  &--draggable {
    cursor: move;
    user-select: none;
  }
}

.e-modal__header-content {
  min-width: 0;
  flex: 1 1 auto;
}

.e-modal__title {
  margin: 0;
  font-family: var(--e-font-family-heading);
  font-size: var(--e-font-size-lg);
  font-weight: var(--e-font-weight-semibold);
  color: var(--e-color-text);
}

// Ações do cabeçalho (ex. excluir o registro aberto), coladas no "×".
.e-modal__header-actions {
  display: flex;
  align-items: center;
  gap: var(--e-space-1);
  flex: 0 0 auto;
  margin-block: calc(-1 * var(--e-space-1));
}

.e-modal__close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;
  width: 28px;
  height: 28px;
  border: none;
  border-radius: var(--e-radius-full);
  background: transparent;
  color: var(--e-color-text-secondary);
  cursor: pointer;

  &:hover {
    background: var(--e-color-surface-hover);
    color: var(--e-color-text);
  }

  &:focus-visible {
    outline: 2px solid var(--e-color-primary-border);
    outline-offset: 2px;
  }
}

.e-modal__content {
  flex: 1 1 auto;
  overflow-y: auto;
  padding: var(--e-space-6);
  font-size: var(--e-font-size-md);
  color: var(--e-color-text);
}

.e-modal__loading {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--e-space-10) 0;
}

.e-modal__loading-icon {
  color: var(--e-color-primary);
  animation: e-modal-spin 0.8s linear infinite;
}

@keyframes e-modal-spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

.e-modal__footer {
  display: flex;
  justify-content: space-between;
  gap: var(--e-space-3);
  padding: var(--e-space-4) var(--e-space-6);
  border-top: 1px solid var(--e-color-border);
}

.e-modal-fade-enter-active,
.e-modal-fade-leave-active {
  transition: opacity var(--e-transition-base);
}

.e-modal-fade-enter-from,
.e-modal-fade-leave-to {
  opacity: 0;
}
</style>
