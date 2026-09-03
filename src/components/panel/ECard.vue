<script setup>
import EIcon from '../icon/EIcon.vue';

/**
 * ECard — container com borda/sombra, usado como moldura de conteúdo (ex.:
 * corpo do EForm). Enquanto `loading` é `true`, o conteúdo (slot padrão e
 * slot `footer`) fica escondido e um spinner centralizado aparece no lugar
 * — então qualquer botão/campo dentro do card também some enquanto
 * carrega, sem precisar desabilitar cada um manualmente.
 *
 * @example
 * <ECard :loading="loading">
 *   Conteúdo do card
 *   <template #footer>Rodapé</template>
 * </ECard>
 */
defineProps({
  /** Enquanto `true`, esconde o conteúdo (slot padrão + `footer`) e mostra um spinner no lugar. */
  loading: {
    type: Boolean,
    default: false,
  },

  /** Remove o fundo/borda/sombra do card, deixando só o conteúdo. */
  transparent: {
    type: Boolean,
    default: false,
  },
});
</script>

<template>
  <div class="e-card" :class="{ 'e-card--transparent': transparent }">
    <div v-if="loading" class="e-card__loading">
      <EIcon icon="progress_activity" size="large" class="e-card__loading-icon" />
    </div>

    <template v-else>
      <div class="e-card__body">
        <slot />
      </div>

      <div v-if="$slots.footer" class="e-card__footer">
        <slot name="footer" />
      </div>
    </template>
  </div>
</template>

<style lang="scss" scoped>
.e-card {
  display: flex;
  flex-direction: column;
  background: var(--e-color-surface);
  border: 1px solid var(--e-color-border);
  border-radius: var(--e-radius-lg);
  box-shadow: var(--e-shadow-sm);
}

.e-card--transparent {
  background: transparent;
  border-color: transparent;
  box-shadow: none;
}

.e-card__body {
  display: flex;
  flex-direction: column;
  gap: var(--e-space-4);
  padding: var(--e-space-6);
}

.e-card__footer {
  padding: var(--e-space-4) var(--e-space-6);
  border-top: 1px solid var(--e-color-border);
}

.e-card__loading {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--e-space-16) var(--e-space-6);
}

.e-card__loading-icon {
  color: var(--e-color-primary);
  animation: e-card-spin 0.8s linear infinite;
}

@keyframes e-card-spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}
</style>
