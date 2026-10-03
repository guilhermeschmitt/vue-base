<script setup>
import { computed } from 'vue';

/**
 * EHeatmap — mapa de calor em linhas × colunas (ex.: dia da semana × hora). É uma `<table>` de verdade: cada célula
 * tem o valor em texto (escondido visualmente, lido pelo leitor de tela) e no `title`; a cor é só a intensidade, na
 * cor primária, do vazio ao maior valor do mapa. Valor `0`/`null` fica sem cor.
 *
 * @example
 * <EHeatmap
 *   title="Tickets issued per hour"
 *   :rows="[{ key: 1, label: 'Mon' }, { key: 2, label: 'Tue' }]"
 *   :columns="[{ key: 9, label: '9:00' }, { key: 10, label: '10:00' }]"
 *   :values="[[3, 5], [1.5, 0]]"
 * />
 */
const props = defineProps({
  /** Nome do mapa: legenda (`caption`) da tabela, escondida visualmente. */
  title: {
    type: String,
    required: true,
  },

  /** Linhas: `{ key, label }`. */
  rows: {
    type: Array,
    default: () => [],
  },

  /** Colunas: `{ key, label }`. */
  columns: {
    type: Array,
    default: () => [],
  },

  /** Valores por linha e coluna, na ordem de `rows`/`columns` (`values[linha][coluna]`). */
  values: {
    type: Array,
    default: () => [],
  },

  /** Formata o valor da célula (texto pro leitor de tela e `title`). */
  formatValue: {
    type: Function,
    default: (value) => (value ?? 0).toLocaleString('en-US'),
  },

  /** Mostra o rótulo de só uma a cada N colunas (as demais ficam só pro leitor de tela). */
  columnLabelEvery: {
    type: Number,
    default: 1,
  },

  /** Textos das pontas da legenda de intensidade. */
  legendLow: {
    type: String,
    default: 'Fewer',
  },
  legendHigh: {
    type: String,
    default: 'More',
  },
});

const max = computed(() => Math.max(0, ...props.values.flat().map((value) => value || 0)));

// Intensidade em 5 degraus (mais fácil de comparar a olho que um gradiente contínuo).
function level(value) {
  if (!value || !max.value) return 0;
  return Math.max(1, Math.ceil((value / max.value) * 5));
}

const cellTitle = (row, column, value) => `${row.label}, ${column.label}: ${props.formatValue(value)}`;
</script>

<template>
  <div class="e-heatmap">
    <div class="e-heatmap__scroll">
      <table class="e-heatmap__table">
        <caption class="e-heatmap__sr">{{ title }}</caption>
        <thead>
          <tr>
            <td />
            <th
              v-for="(column, index) in columns"
              :key="column.key"
              scope="col"
              class="e-heatmap__column"
            >
              <span :class="{ 'e-heatmap__sr': index % columnLabelEvery !== 0 }">{{ column.label }}</span>
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(row, rowIndex) in rows" :key="row.key">
            <th scope="row" class="e-heatmap__row">{{ row.label }}</th>
            <td
              v-for="(column, columnIndex) in columns"
              :key="column.key"
              class="e-heatmap__cell"
              :class="`e-heatmap__cell--${level(values[rowIndex]?.[columnIndex])}`"
              :title="cellTitle(row, column, values[rowIndex]?.[columnIndex])"
            >
              <span class="e-heatmap__sr">{{ formatValue(values[rowIndex]?.[columnIndex]) }}</span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="e-heatmap__legend" aria-hidden="true">
      <span>{{ legendLow }}</span>
      <span v-for="step in 6" :key="step" class="e-heatmap__swatch" :class="`e-heatmap__cell--${step - 1}`" />
      <span>{{ legendHigh }}</span>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.e-heatmap {
  display: flex;
  flex-direction: column;
  gap: var(--e-space-3);
  min-width: 0;
}

.e-heatmap__scroll {
  overflow-x: auto;
}

.e-heatmap__table {
  width: 100%;
  min-width: 480px;
  border-collapse: separate;
  border-spacing: 3px;
  table-layout: fixed;
  font-size: var(--e-font-size-xs);
  color: var(--e-color-text-secondary);
}

.e-heatmap__column {
  font-weight: var(--e-font-weight-medium);
  text-align: left;
  white-space: nowrap;
  overflow: visible;
}

.e-heatmap__row {
  width: 3rem;
  padding-right: var(--e-space-2);
  font-weight: var(--e-font-weight-medium);
  text-align: left;
  white-space: nowrap;
}

.e-heatmap__cell {
  height: 28px;
  border-radius: var(--e-radius-sm);
}

// 0 = vazio; 1–5 = intensidade da cor primária sobre a superfície.
.e-heatmap__cell--0 {
  background: var(--e-color-surface-hover);
}
.e-heatmap__cell--1 {
  background: color-mix(in srgb, var(--e-color-primary) 18%, var(--e-color-surface));
}
.e-heatmap__cell--2 {
  background: color-mix(in srgb, var(--e-color-primary) 36%, var(--e-color-surface));
}
.e-heatmap__cell--3 {
  background: color-mix(in srgb, var(--e-color-primary) 56%, var(--e-color-surface));
}
.e-heatmap__cell--4 {
  background: color-mix(in srgb, var(--e-color-primary) 78%, var(--e-color-surface));
}
.e-heatmap__cell--5 {
  background: var(--e-color-primary);
}

.e-heatmap__legend {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: var(--e-space-1);
  font-size: var(--e-font-size-xs);
  color: var(--e-color-text-secondary);
}

.e-heatmap__swatch {
  width: 14px;
  height: 14px;
  border-radius: 3px;
}

.e-heatmap__sr {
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
