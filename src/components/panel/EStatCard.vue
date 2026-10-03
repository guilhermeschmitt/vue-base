<script setup>
import { computed } from 'vue';
import EIcon from '../icon/EIcon.vue';
import ESkeleton from './ESkeleton.vue';

/**
 * EStatCard — card de indicador (KPI): um número em destaque com o rótulo
 * acima, um ícone opcional em "pastilha" colorida e uma linha de apoio
 * abaixo (ex.: o período que o número cobre). O `type` só colore a pastilha
 * do ícone — o número e o texto continuam com a cor padrão, pra que a cor
 * nunca seja a única forma de distinguir um indicador do outro (o rótulo
 * sempre vem junto). Enquanto `loading`, mostra skeletons no lugar.
 *
 * @example
 * <EStatCard label="Em andamento" :value="3" icon="play_circle" type="primary" />
 *
 * @example Com linha de apoio
 * <EStatCard label="Em risco" :value="5" icon="warning" type="danger" description="7+ dias sem treinar" />
 */
const props = defineProps({
  /** Rótulo do indicador, exibido acima do valor. */
  label: {
    type: String,
    default: '',
  },

  /** Valor em destaque — número ou texto já formatado (ex.: `"82%"`). */
  value: {
    type: [String, Number],
    default: null,
  },

  /** Nome do ícone (Material Symbols) exibido na pastilha. Sem ele, a pastilha não é renderizada. */
  icon: {
    type: String,
    default: '',
  },

  /**
   * Cor semântica da pastilha do ícone.
   * @values 'neutral' | 'primary' | 'success' | 'warning' | 'danger' | 'info'
   */
  type: {
    type: String,
    default: 'neutral',
    validator: (value) => ['neutral', 'primary', 'success', 'warning', 'danger', 'info'].includes(value),
  },

  /** Linha de apoio abaixo do valor (ex.: período ou regra que o número segue). */
  description: {
    type: String,
    default: '',
  },

  /** Enquanto `true`, troca o conteúdo por skeletons. */
  loading: {
    type: Boolean,
    default: false,
  },

  /**
   * Variação em relação a um período anterior (ex.: `12.5` = +12.5%), mostrada abaixo do valor com seta e sinal.
   * `null` esconde a linha (ex.: sem dado no período anterior pra comparar).
   */
  delta: {
    type: Number,
    default: null,
  },

  /** Unidade da variação: `'%'` (padrão) ou outra, ex. `' pp'` (pontos percentuais, pra variação de uma taxa). */
  deltaSuffix: {
    type: String,
    default: '%',
  },

  /** Texto depois da variação (ex.: `"vs. previous 7 days"`). */
  deltaLabel: {
    type: String,
    default: '',
  },

  /**
   * Que direção é boa: `'up'` (subir fica verde, cair vermelho), `'down'` (o contrário, ex. tempo de espera) ou
   * `'none'` (sem cor — só informa). A seta e o sinal sempre acompanham, a cor nunca é a única pista.
   * @values 'up' | 'down' | 'none'
   */
  deltaGood: {
    type: String,
    default: 'up',
    validator: (value) => ['up', 'down', 'none'].includes(value),
  },
});

const displayValue = computed(() => (props.value === null || props.value === undefined ? '—' : props.value));

// Arredondada a uma casa; abaixo disso conta como "sem mudança".
const deltaRounded = computed(() =>
  props.delta === null || props.delta === undefined ? null : Math.round(props.delta * 10) / 10,
);
const deltaDirection = computed(() => (!deltaRounded.value ? 'flat' : deltaRounded.value > 0 ? 'up' : 'down'));
const deltaTone = computed(() => {
  if (props.deltaGood === 'none' || deltaDirection.value === 'flat') return 'neutral';
  return deltaDirection.value === props.deltaGood ? 'good' : 'bad';
});
const deltaText = computed(() => {
  const value = deltaRounded.value;
  const sign = value > 0 ? '+' : value < 0 ? '−' : '';
  return `${sign}${Math.abs(value).toLocaleString('en-US')}${props.deltaSuffix}`;
});
const DELTA_ICONS = { up: 'trending_up', down: 'trending_down', flat: 'trending_flat' };
</script>

<template>
  <div class="e-stat-card" :aria-busy="loading">
    <template v-if="loading">
      <div class="e-stat-card__content">
        <ESkeleton height="0.875rem" width="55%" />
        <ESkeleton height="2rem" width="35%" />
        <ESkeleton v-if="description" height="0.75rem" width="70%" />
      </div>
      <ESkeleton v-if="icon" width="40px" height="40px" radius="var(--e-radius-md)" />
    </template>

    <template v-else>
      <div class="e-stat-card__content">
        <p class="e-stat-card__label">{{ label }}</p>
        <p class="e-stat-card__value">{{ displayValue }}</p>
        <p v-if="description" class="e-stat-card__description">{{ description }}</p>
        <p v-if="deltaRounded !== null" class="e-stat-card__delta" :class="`e-stat-card__delta--${deltaTone}`">
          <EIcon :icon="DELTA_ICONS[deltaDirection]" class="e-stat-card__delta-icon" aria-hidden="true" />
          <span class="e-stat-card__delta-value">{{ deltaText }}</span>
          <span v-if="deltaLabel" class="e-stat-card__delta-label">{{ deltaLabel }}</span>
        </p>
        <slot />
      </div>

      <span v-if="icon" class="e-stat-card__icon" :class="`e-stat-card__icon--${type}`" aria-hidden="true">
        <EIcon :icon="icon" />
      </span>
    </template>
  </div>
</template>

<style lang="scss" scoped>
.e-stat-card {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--e-space-4);
  padding: var(--e-space-5) var(--e-space-6);
  background: var(--e-color-surface);
  border: 1px solid var(--e-color-border);
  border-radius: var(--e-radius-lg);
  box-shadow: var(--e-shadow-sm);
}

.e-stat-card__content {
  display: flex;
  flex-direction: column;
  gap: var(--e-space-1);
  min-width: 0;
  flex: 1 1 auto;
}

.e-stat-card__label {
  margin: 0;
  font-size: var(--e-font-size-sm);
  font-weight: var(--e-font-weight-medium);
  color: var(--e-color-text-secondary);
}

.e-stat-card__value {
  margin: 0;
  font-family: var(--e-font-family-heading);
  font-size: var(--e-font-size-3xl);
  font-weight: var(--e-font-weight-semibold);
  line-height: 1.2;
  color: var(--e-color-text);
}

.e-stat-card__description {
  margin: 0;
  font-size: var(--e-font-size-xs);
  color: var(--e-color-text-secondary);
}

.e-stat-card__delta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 2px var(--e-space-1);
  margin: var(--e-space-1) 0 0;
  font-size: var(--e-font-size-xs);
  color: var(--e-color-text-secondary);

  &--good .e-stat-card__delta-icon,
  &--good .e-stat-card__delta-value {
    color: var(--e-color-success);
  }

  &--bad .e-stat-card__delta-icon,
  &--bad .e-stat-card__delta-value {
    color: var(--e-color-danger);
  }
}

.e-stat-card__delta-icon {
  font-size: 1rem;
}

.e-stat-card__delta-value {
  font-weight: var(--e-font-weight-semibold);
  font-variant-numeric: tabular-nums;
}

.e-stat-card__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;
  width: 40px;
  height: 40px;
  border-radius: var(--e-radius-md);
  color: var(--e-color-text-secondary);
  background: var(--e-color-surface-hover);

  &--primary {
    color: var(--e-color-primary);
    background: var(--e-color-primary-subtle);
  }

  &--success {
    color: var(--e-color-success);
    background: var(--e-color-success-subtle);
  }

  &--warning {
    color: var(--e-color-warning);
    background: var(--e-color-warning-subtle);
  }

  &--danger {
    color: var(--e-color-danger);
    background: var(--e-color-danger-subtle);
  }

  &--info {
    color: var(--e-color-info);
    background: var(--e-color-info-subtle);
  }
}
</style>
