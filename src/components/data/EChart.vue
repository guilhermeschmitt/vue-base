<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import {
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  Legend,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
  Tooltip,
} from 'chart.js';
import { useTheme } from '../../composables/theme';

Chart.register(
  BarController,
  BarElement,
  LineController,
  LineElement,
  PointElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
);

/**
 * EChart — gráfico de barras ou linhas (Chart.js por baixo, só os módulos de barra/linha registrados). As cores vêm
 * dos tokens da lib (`tone` de cada série) e são relidas quando o tema muda, então claro/escuro funcionam sozinhos.
 *
 * Acessibilidade: o `<canvas>` é uma imagem nomeada por `title` (`role="img"`), e os mesmos números vão numa tabela
 * escondida visualmente logo abaixo — leitor de tela lê a tabela, não o desenho. Com "reduzir movimento" no sistema,
 * sem animação.
 *
 * @example
 * <EChart
 *   type="bar"
 *   title="Tickets per day"
 *   :labels="['25 Sep', '26 Sep']"
 *   :datasets="[{ label: 'Served', data: [20, 18], tone: 'primary' }, { label: 'Cancelled', data: [2, 1], tone: 'warning' }]"
 *   stacked
 * />
 */
const props = defineProps({
  /** @values 'bar' | 'line' */
  type: {
    type: String,
    default: 'bar',
    validator: (value) => ['bar', 'line'].includes(value),
  },

  /** Nome do gráfico: vira o `aria-label` do canvas e a legenda (`caption`) da tabela escondida. */
  title: {
    type: String,
    required: true,
  },

  /** Rótulos do eixo X (um por ponto). */
  labels: {
    type: Array,
    default: () => [],
  },

  /**
   * Séries: `{ label, data, tone?, details? }`. `details` (opcional, alinhado com `data`) é um texto a mais por ponto:
   * vai numa segunda linha do tooltip e, entre parênteses, na tabela escondida (ex.: as repetições de uma carga). `data` alinhado com `labels` (`null` = sem valor naquele ponto, a linha
   * interrompe). `tone`: `'primary' | 'success' | 'warning' | 'danger' | 'info' | 'neutral'` (padrão pela ordem).
   */
  datasets: {
    type: Array,
    default: () => [],
  },

  /** Barras empilhadas (só `type="bar"`). */
  stacked: {
    type: Boolean,
    default: false,
  },

  /** Altura do gráfico (CSS). A largura acompanha o container. */
  height: {
    type: String,
    default: '260px',
  },

  /** Formata os valores do eixo Y, do tooltip e da tabela escondida (ex.: segundos → "8m"). */
  formatValue: {
    type: Function,
    default: (value) => (value === null || value === undefined ? '—' : value.toLocaleString('en-US')),
  },

  /** Mostra a legenda mesmo com uma série só (ex.: o nome dela não está no título). */
  showLegend: {
    type: Boolean,
    default: false,
  },

  /** Esconde a legenda (ex.: uma série só, já explicada pelo título). */
  hideLegend: {
    type: Boolean,
    default: false,
  },
});

const DEFAULT_TONES = ['primary', 'warning', 'neutral', 'info', 'success', 'danger'];
const TONE_TOKENS = {
  primary: '--e-color-primary',
  success: '--e-color-success',
  warning: '--e-color-warning',
  danger: '--e-color-danger',
  info: '--e-color-info',
  neutral: '--e-color-border-strong',
};

const { resolvedTheme } = useTheme();
const canvas = ref(null);
let chart = null;

function token(name) {
  return getComputedStyle(canvas.value).getPropertyValue(name).trim();
}

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function buildConfig() {
  const text = token('--e-color-text-secondary');
  const grid = token('--e-color-border');
  const font = { family: token('--e-font-family-base'), size: 12 };
  const isLine = props.type === 'line';

  return {
    type: props.type,
    data: {
      labels: props.labels,
      datasets: props.datasets.map((dataset, index) => {
        const color = token(TONE_TOKENS[dataset.tone || DEFAULT_TONES[index % DEFAULT_TONES.length]]);
        return {
          label: dataset.label,
          data: dataset.data,
          backgroundColor: color,
          borderColor: color,
          borderWidth: isLine ? 2 : 0,
          borderRadius: isLine ? 0 : 3,
          pointRadius: isLine ? 3 : 0,
          pointHoverRadius: isLine ? 5 : 0,
          // Monotônica: a curva nunca passa do valor real entre dois pontos.
          cubicInterpolationMode: 'monotone',
          spanGaps: false,
          maxBarThickness: 36,
        };
      }),
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: reducedMotion() ? false : { duration: 300 },
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: {
          display: !props.hideLegend && (props.showLegend || props.datasets.length > 1),
          position: 'bottom',
          labels: { color: text, font, boxWidth: 12, boxHeight: 12, useBorderRadius: true, borderRadius: 2 },
        },
        tooltip: {
          callbacks: {
            label: (item) => `${item.dataset.label}: ${props.formatValue(item.raw)}`,
            afterLabel: (item) => props.datasets[item.datasetIndex].details?.[item.dataIndex] ?? '',
          },
        },
      },
      scales: {
        x: {
          stacked: props.stacked,
          grid: { display: false },
          border: { color: grid },
          ticks: { color: text, font, maxRotation: 0, autoSkipPadding: 12 },
        },
        y: {
          stacked: props.stacked,
          beginAtZero: true,
          grid: { color: grid },
          border: { display: false },
          ticks: { color: text, font, precision: 0, callback: (value) => props.formatValue(value) },
        },
      },
    },
  };
}

function render() {
  if (!canvas.value) return;
  chart?.destroy();
  chart = new Chart(canvas.value, buildConfig());
}

onMounted(render);
onBeforeUnmount(() => chart?.destroy());
// Dados, tipo ou tema mudaram: recria (as cores vêm dos tokens do tema ativo).
watch(() => [props.type, props.labels, props.datasets, props.stacked, props.showLegend, resolvedTheme.value], render, {
  deep: true,
});

const rows = computed(() =>
  props.labels.map((label, index) => ({
    label,
    values: props.datasets.map((dataset) => {
      const value = props.formatValue(dataset.data[index] ?? null);
      const detail = dataset.details?.[index];
      return detail ? `${value} (${detail})` : value;
    }),
  })),
);
</script>

<template>
  <div class="e-chart">
    <div class="e-chart__canvas" :style="{ height }">
      <canvas ref="canvas" role="img" :aria-label="`${title}. The values are in the table that follows.`" />
    </div>

    <!-- A classe fica no `div`: uma tabela ignora `width: 1px` e alargaria a página em tela estreita. -->
    <div class="e-chart__sr-table">
      <table>
        <caption>
          {{
            title
          }}
        </caption>
        <thead>
          <tr>
            <th scope="col"><span>Label</span></th>
            <th v-for="dataset in datasets" :key="dataset.label" scope="col">{{ dataset.label }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in rows" :key="row.label">
            <th scope="row">{{ row.label }}</th>
            <td v-for="(value, index) in row.values" :key="index">{{ value }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.e-chart {
  position: relative;
  min-width: 0;
}

.e-chart__canvas {
  position: relative;
  width: 100%;
}

// Escondida só visualmente: o leitor de tela lê os números.
.e-chart__sr-table {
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
