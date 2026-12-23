<script setup>
import { computed } from 'vue';
import EIcon from '../icon/EIcon.vue';

/**
 * ECallout — bloco de destaque no meio do conteúdo: uma explicação de como a
 * tela funciona, um aviso ou um erro que diz respeito à tela inteira (não a um
 * campo — esse vai no `error` do próprio input). Fundo e borda esquerda na cor
 * do `type`; o conteúdo vai no slot padrão (texto, `<ul>`, `<strong>` já
 * estilizados).
 *
 * É estático: pra algo que aparece e some sozinho, use `useToast()`. Pra ser
 * anunciado por leitor de tela quando aparece (ex.: erro depois de tentar
 * salvar), passe `role="alert"` — cai direto no elemento raiz.
 *
 * @example Ajuda da tela
 * <ECallout title="How the times work">
 *   <ul>
 *     <li><strong>ET:</strong> time for one unit.</li>
 *     <li><strong>AT:</strong> extra time for each additional unit.</li>
 *   </ul>
 * </ECallout>
 *
 * @example Erro da tela, sem título
 * <ECallout v-if="missing" type="danger" role="alert">Fill the highlighted cells before continuing.</ECallout>
 */
const props = defineProps({
  /**
   * Cor/semântica do bloco.
   * @values 'primary' | 'info' | 'success' | 'warning' | 'danger'
   */
  type: {
    type: String,
    default: 'primary',
    validator: (value) => ['primary', 'info', 'success', 'warning', 'danger'].includes(value),
  },

  /** Título em destaque, na cor do `type`, ao lado do ícone. */
  title: {
    type: String,
    default: '',
  },

  /**
   * Ícone (Material Symbols). Sem a prop, usa o padrão do `type` (`info`,
   * `check_circle`, `warning`, `error`); `""` esconde o ícone.
   */
  icon: {
    type: String,
    default: undefined,
  },
});

const DEFAULT_ICONS = {
  primary: 'info',
  info: 'info',
  success: 'check_circle',
  warning: 'warning',
  danger: 'error',
};

const resolvedIcon = computed(() => (props.icon === undefined ? DEFAULT_ICONS[props.type] : props.icon));
</script>

<template>
  <div class="e-callout" :class="`e-callout--${type}`">
    <div v-if="title" class="e-callout__title">
      <EIcon v-if="resolvedIcon" :icon="resolvedIcon" size="small" aria-hidden="true" />
      {{ title }}
    </div>
    <div class="e-callout__body">
      <!-- Sem título, o ícone vai ao lado do conteúdo. -->
      <EIcon
        v-if="!title && resolvedIcon"
        :icon="resolvedIcon"
        size="small"
        class="e-callout__icon"
        aria-hidden="true"
      />
      <div class="e-callout__content">
        <slot />
      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.e-callout {
  --e-callout-accent: var(--e-color-primary);
  --e-callout-background: var(--e-color-primary-subtle);
  --e-callout-border: var(--e-color-primary-border);

  display: flex;
  flex-direction: column;
  gap: var(--e-space-2);
  padding: var(--e-space-4) var(--e-space-5);
  border: 1px solid var(--e-callout-border);
  border-left: 4px solid var(--e-callout-accent);
  border-radius: var(--e-radius-md);
  background: var(--e-callout-background);
  color: var(--e-color-text-secondary);
  font-size: var(--e-font-size-sm);
}

@each $type in info, success, warning, danger {
  .e-callout--#{$type} {
    --e-callout-accent: var(--e-color-#{$type});
    --e-callout-background: var(--e-color-#{$type}-subtle);
    --e-callout-border: var(--e-color-#{$type}-border);
  }
}

.e-callout__title {
  display: inline-flex;
  align-items: center;
  gap: var(--e-space-2);
  color: var(--e-callout-accent);
  font-size: var(--e-font-size-md);
  font-weight: var(--e-font-weight-semibold);
}

.e-callout__body {
  display: flex;
  align-items: flex-start;
  gap: var(--e-space-2);
}

.e-callout__icon {
  flex: 0 0 auto;
  color: var(--e-callout-accent);
}

.e-callout__content {
  flex: 1 1 auto;
  min-width: 0;
}

.e-callout__content :slotted(ul) {
  display: flex;
  flex-direction: column;
  gap: var(--e-space-1);
  margin: 0;
  padding-left: var(--e-space-5);
}

.e-callout__content :slotted(p) {
  margin: 0;
}

// Ícone no meio do texto (ex.: "clique em <EIcon icon="add" />") alinhado com a linha.
.e-callout__content :slotted(.e-icon) {
  vertical-align: middle;
}

.e-callout__content :slotted(strong) {
  color: var(--e-color-text);
  font-weight: var(--e-font-weight-medium);
}
</style>
