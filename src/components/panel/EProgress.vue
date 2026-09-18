<script setup>
import { computed } from 'vue';

/**
 * EProgress — barra de progresso (inspirada no Progress do shadcn/ui,
 * https://ui.shadcn.com/docs/components/base/progress). Só exibe um valor,
 * não é interativa.
 *
 * O preenchimento é `value / max` (limitado a 0–100%). Com `label`, o texto
 * aparece acima da barra, à esquerda; com `show-value`, o valor aparece à
 * direita — por padrão a porcentagem (`60%`), ou o texto de `value-label`
 * se for passado (ex.: `"3 / 7"`, quando a porcentagem não é a leitura
 * mais natural). Ambos têm slot (`#label`/`#value`) pra conteúdo custom.
 *
 * Sem `value` (ou com `indeterminate`), a barra fica em estado "carregando,
 * sem previsão": um trecho corre em loop e o `aria-valuenow` é omitido, como
 * manda a semântica de `role="progressbar"`.
 *
 * A cor segue o `type` (tokens `--e-color-<type>`); `color` sobrescreve com
 * qualquer valor CSS. Ambos respeitam o white-label dos tokens.
 *
 * @example Porcentagem simples
 * <EProgress :value="60" label="Upload" show-value />
 *
 * @example Contagem no lugar da porcentagem
 * <EProgress :value="3" :max="7" label="Exercícios" show-value value-label="3 / 7" type="success" />
 *
 * @example Indeterminada
 * <EProgress indeterminate label="Processando" />
 */
const props = defineProps({
  /** Valor atual, entre 0 e `max`. Sem valor, a barra fica indeterminada. */
  value: {
    type: Number,
    default: undefined,
  },

  /** Valor que representa 100%. */
  max: {
    type: Number,
    default: 100,
  },

  /** Texto exibido acima da barra, à esquerda. Sem ele (e sem slot `#label`), a linha de cabeçalho só aparece se `show-value` estiver ligado. */
  label: {
    type: String,
    default: '',
  },

  /** Exibe o valor (porcentagem, ou `value-label`) acima da barra, à direita. */
  showValue: {
    type: Boolean,
    default: false,
  },

  /** Texto exibido no lugar da porcentagem quando `show-value` está ligado (ex.: `"3 / 7"`). */
  valueLabel: {
    type: String,
    default: '',
  },

  /**
   * Cor semântica do preenchimento, a partir dos tokens `--e-color-<type>`.
   * @values 'primary' | 'success' | 'warning' | 'danger' | 'info'
   */
  type: {
    type: String,
    default: 'primary',
    validator: (value) => ['primary', 'success', 'warning', 'danger', 'info'].includes(value),
  },

  /** Cor customizada do preenchimento (qualquer valor CSS, ex.: `"#c98c36"` ou `"var(--minha-cor)"`). Tem prioridade sobre `type`. */
  color: {
    type: String,
    default: '',
  },

  /**
   * Espessura da barra.
   * @values 'small' | 'medium' | 'large'
   */
  size: {
    type: String,
    default: 'medium',
    validator: (value) => ['small', 'medium', 'large'].includes(value),
  },

  /** Força o estado indeterminado, mesmo com `value`. */
  indeterminate: {
    type: Boolean,
    default: false,
  },
});

const labelId = `e-progress-label-${Math.random().toString(36).slice(2, 9)}`;

const isIndeterminate = computed(() => props.indeterminate || props.value === undefined || props.value === null);

const percent = computed(() => {
  if (isIndeterminate.value || !props.max) return 0;
  return Math.min(100, Math.max(0, (props.value / props.max) * 100));
});

const roundedPercent = computed(() => Math.round(percent.value));

const displayValue = computed(() => props.valueLabel || `${roundedPercent.value}%`);

const fillStyle = computed(() => ({
  ...(isIndeterminate.value ? {} : { width: `${percent.value}%` }),
  ...(props.color ? { background: props.color } : {}),
}));
</script>

<template>
  <div class="e-progress" :class="[`e-progress--size-${size}`, `e-progress--${type}`]">
    <div v-if="label || $slots.label || showValue || $slots.value" class="e-progress__header">
      <span v-if="label || $slots.label" :id="labelId" class="e-progress__label">
        <slot name="label">{{ label }}</slot>
      </span>
      <span v-if="(showValue || $slots.value) && !isIndeterminate" class="e-progress__value">
        <slot name="value" :value="value" :percent="roundedPercent">{{ displayValue }}</slot>
      </span>
    </div>

    <div
      class="e-progress__track"
      role="progressbar"
      :aria-labelledby="label || $slots.label ? labelId : undefined"
      :aria-valuemin="0"
      :aria-valuemax="max"
      :aria-valuenow="isIndeterminate ? undefined : value"
      :aria-valuetext="isIndeterminate ? undefined : displayValue"
    >
      <div
        class="e-progress__fill"
        :class="{ 'e-progress__fill--indeterminate': isIndeterminate }"
        :style="fillStyle"
      />
    </div>
  </div>
</template>

<style lang="scss" scoped>
.e-progress {
  display: flex;
  flex-direction: column;
  gap: var(--e-space-2);
  width: 100%;

  --e-progress-color: var(--e-color-primary);

  &--success {
    --e-progress-color: var(--e-color-success);
  }

  &--warning {
    --e-progress-color: var(--e-color-warning);
  }

  &--danger {
    --e-progress-color: var(--e-color-danger);
  }

  &--info {
    --e-progress-color: var(--e-color-info);
  }

  &--size-small {
    --e-progress-height: 4px;
  }

  &--size-medium {
    --e-progress-height: 8px;
  }

  &--size-large {
    --e-progress-height: 12px;
  }
}

.e-progress__header {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--e-space-3);
  font-size: var(--e-font-size-sm);
}

.e-progress__label {
  font-weight: var(--e-font-weight-medium);
  color: var(--e-color-text);
}

.e-progress__value {
  margin-left: auto;
  font-variant-numeric: tabular-nums;
  color: var(--e-color-text-secondary);
}

.e-progress__track {
  position: relative;
  height: var(--e-progress-height);
  border-radius: var(--e-radius-full);
  background: var(--e-color-border);
  overflow: hidden;
}

.e-progress__fill {
  height: 100%;
  border-radius: var(--e-radius-full);
  background: var(--e-progress-color);
  transition: width var(--e-transition-base);

  &--indeterminate {
    position: absolute;
    width: 40%;
    animation: e-progress-indeterminate 1.4s ease-in-out infinite;
  }
}

@keyframes e-progress-indeterminate {
  from {
    left: -40%;
  }
  to {
    left: 100%;
  }
}

@media (prefers-reduced-motion: reduce) {
  .e-progress__fill {
    transition: none;

    &--indeterminate {
      // Sem movimento: barra cheia com opacidade reduzida sinaliza "em andamento".
      left: 0;
      width: 100%;
      opacity: 0.5;
      animation: none;
    }
  }
}
</style>
