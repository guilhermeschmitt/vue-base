<script setup>
import { computed } from 'vue';
import EIcon from '../../icon/EIcon.vue';

/**
 * Variação de um indicador contra um período anterior (seta + sinal + valor), usada pelo `EStatCard` e pelo
 * `EStatStrip`. Arredonda a uma casa; zero vira "sem mudança". A cor segue `good` e nunca é a única pista.
 * `label` aparece depois do valor, ou só pro leitor de tela com `hideLabel`.
 */
const props = defineProps({
  delta: { type: Number, required: true },
  suffix: { type: String, default: '%' },
  label: { type: String, default: '' },
  hideLabel: { type: Boolean, default: false },
  /** @values 'up' | 'down' | 'none' */
  good: { type: String, default: 'up' },
});

const rounded = computed(() => Math.round(props.delta * 10) / 10);
const direction = computed(() => (!rounded.value ? 'flat' : rounded.value > 0 ? 'up' : 'down'));
const tone = computed(() => {
  if (props.good === 'none' || direction.value === 'flat') return 'neutral';
  return direction.value === props.good ? 'good' : 'bad';
});
const text = computed(() => {
  const sign = rounded.value > 0 ? '+' : rounded.value < 0 ? '−' : '';
  return `${sign}${Math.abs(rounded.value).toLocaleString('en-US')}${props.suffix}`;
});
const ICONS = { up: 'trending_up', down: 'trending_down', flat: 'trending_flat' };
</script>

<template>
  <span class="e-stat-delta" :class="`e-stat-delta--${tone}`">
    <EIcon :icon="ICONS[direction]" class="e-stat-delta__icon" aria-hidden="true" />
    <span class="e-stat-delta__value">{{ text }}</span>
    <span v-if="label" class="e-stat-delta__label" :class="{ 'e-stat-delta__label--hidden': hideLabel }">{{
      label
    }}</span>
  </span>
</template>

<style lang="scss" scoped>
.e-stat-delta {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 2px var(--e-space-1);
  font-size: var(--e-font-size-xs);
  color: var(--e-color-text-secondary);

  &--good .e-stat-delta__icon,
  &--good .e-stat-delta__value {
    color: var(--e-color-success);
  }

  &--bad .e-stat-delta__icon,
  &--bad .e-stat-delta__value {
    color: var(--e-color-danger);
  }
}

.e-stat-delta__icon {
  font-size: 1rem;
}

.e-stat-delta__value {
  font-weight: var(--e-font-weight-semibold);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

// Só pro leitor de tela (o contexto da comparação já está na tela).
.e-stat-delta__label--hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
</style>
