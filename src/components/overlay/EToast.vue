<script setup>
import EIcon from '../icon/EIcon.vue';
import { useToast } from '../../composables/toast';

/**
 * EToast — pilha de notificações (canto superior direito), no mesmo
 * modelo do Toast do PrimeVue (https://primevue.dev/toast/). Não recebe
 * props: renderiza a fila compartilhada do `useToast()` — precisa ser
 * colocado **uma única vez** em algum lugar da app hospedeira (ex.: perto
 * da raiz do `App.vue`), do mesmo jeito que o `EModalContainer`.
 *
 * @example No template raiz da app hospedeira (ex.: App.vue), uma única vez:
 * <RouterView />
 * <EToast />
 *
 * @example Em qualquer componente da app, depois disso:
 * import { useToast } from '@guilherme/vue-base';
 * const toast = useToast();
 * toast.success('Registro salvo com sucesso.');
 */
const { toasts, remove } = useToast();

const ICONS = {
  success: 'check_circle',
  error: 'error',
  warn: 'warning',
  info: 'info',
};
</script>

<template>
  <Teleport to="body">
    <div class="e-toast">
      <TransitionGroup name="e-toast-item" tag="div" class="e-toast__list">
        <div
          v-for="toast in toasts"
          :key="toast.id"
          class="e-toast__item"
          :class="`e-toast__item--${toast.severity}`"
          role="alert"
        >
          <EIcon :icon="ICONS[toast.severity] || 'info'" class="e-toast__icon" />

          <div class="e-toast__body">
            <p v-if="toast.summary" class="e-toast__summary">{{ toast.summary }}</p>
            <p v-if="toast.detail" class="e-toast__detail">{{ toast.detail }}</p>
          </div>

          <button type="button" class="e-toast__close" aria-label="Fechar" @click="remove(toast.id)">
            <EIcon icon="close" size="small" />
          </button>
        </div>
      </TransitionGroup>
    </div>
  </Teleport>
</template>

<style lang="scss" scoped>
.e-toast {
  position: fixed;
  top: var(--e-space-4);
  right: var(--e-space-4);
  z-index: var(--e-z-toast);
  width: 360px;
  max-width: calc(100vw - var(--e-space-8));
  pointer-events: none;
}

.e-toast__list {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: var(--e-space-2);
}

.e-toast__item {
  display: flex;
  align-items: flex-start;
  gap: var(--e-space-3);
  padding: var(--e-space-3) var(--e-space-4);
  background: var(--e-color-surface);
  border: 1px solid var(--e-color-border);
  border-left: 4px solid var(--e-color-text-secondary);
  border-radius: var(--e-radius-md);
  box-shadow: var(--e-shadow-md);
  pointer-events: auto;

  &--success {
    border-left-color: var(--e-color-success);
  }

  &--error {
    border-left-color: var(--e-color-danger);
  }

  &--warn {
    border-left-color: var(--e-color-warning);
  }

  &--info {
    border-left-color: var(--e-color-info);
  }
}

.e-toast__icon {
  flex: 0 0 auto;
  margin-top: 2px;
}

.e-toast__item--success .e-toast__icon {
  color: var(--e-color-success);
}

.e-toast__item--error .e-toast__icon {
  color: var(--e-color-danger);
}

.e-toast__item--warn .e-toast__icon {
  color: var(--e-color-warning);
}

.e-toast__item--info .e-toast__icon {
  color: var(--e-color-info);
}

.e-toast__body {
  flex: 1 1 auto;
  min-width: 0;
}

.e-toast__summary {
  margin: 0;
  font-size: var(--e-font-size-sm);
  font-weight: var(--e-font-weight-semibold);
  color: var(--e-color-text);
}

.e-toast__detail {
  margin: var(--e-space-1) 0 0;
  font-size: var(--e-font-size-sm);
  color: var(--e-color-text-secondary);
}

.e-toast__close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;
  border: none;
  background: transparent;
  color: var(--e-color-text-secondary);
  cursor: pointer;

  &:hover {
    color: var(--e-color-text);
  }

  &:focus-visible {
    outline: 2px solid var(--e-color-primary-border);
    outline-offset: 2px;
    border-radius: var(--e-radius-sm);
  }
}

.e-toast-item-enter-active,
.e-toast-item-leave-active {
  transition:
    opacity var(--e-transition-base),
    transform var(--e-transition-base);
}

.e-toast-item-enter-from,
.e-toast-item-leave-to {
  opacity: 0;
  transform: translateX(24px);
}

.e-toast-item-leave-active {
  position: absolute;
  width: 100%;
}
</style>
