<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import {
  ArcElement,
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  Legend,
  LinearScale,
  LineController,
  LineElement,
  PieController,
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
  PieController,
  ArcElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
);

/**
 * EChart — gráfico de barras, linhas ou pizza (Chart.js por baixo, só os módulos desses três registrados). As cores vêm
 * dos tokens da lib (`tone` de cada série) e são relidas quando o tema muda, então claro/escuro funcionam sozinhos.
 *
 * Acessibilidade: o `<canvas>` é uma imagem nomeada por `title` (`role="img"`), e os mesmos números vão numa tabela
 * escondida visualmente logo abaixo — leitor de tela lê a tabela, não o desenho. Com "reduzir movimento" no sistema,
 * sem animação.
 *
 * Na pizza (uma série só, um ponto por fatia) a identificação não depende da cor: cada fatia tem um número, desenhado
 * junto a ela e repetido na legenda (em HTML, na mesma ordem), que traz o rótulo, o valor e a porcentagem.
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
  /** @values 'bar' | 'line' | 'pie' */
  type: {
    type: String,
    default: 'bar',
    validator: (value) => ['bar', 'line', 'pie'].includes(value),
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
   * Na pizza só a primeira série é desenhada, e `tones` (alinhado com `data`) dá o tom de cada fatia.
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

  /** Sem animação, pra o desenho sair pronto (impressão). "Reduzir movimento" no sistema já desliga. */
  animate: {
    type: Boolean,
    default: true,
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

const still = () => !props.animate || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

const isPie = computed(() => props.type === 'pie');
const sliceTone = (index) => props.datasets[0]?.tones?.[index] || DEFAULT_TONES[index % DEFAULT_TONES.length];

// Fatias pequenas e vizinhas teriam os números sobrepostos: cada um fica pelo menos `gap` radianos depois do anterior.
function spread(angles, gap) {
  return angles.reduce((placed, angle) => {
    placed.push(placed.length ? Math.max(angle, placed.at(-1) + gap) : angle);
    return placed;
  }, []);
}

/** O número de cada fatia, do lado de fora dela (o mesmo da legenda). */
const sliceNumbers = {
  id: 'sliceNumbers',
  afterDatasetsDraw(instance) {
    const arcs = instance.getDatasetMeta(0).data;
    if (!arcs.length) return;
    const { ctx } = instance;
    const radius = arcs[0].outerRadius + 13;
    const angles = spread(
      arcs.map((arc) => (arc.startAngle + arc.endAngle) / 2),
      19 / radius,
    );
    ctx.save();
    ctx.font = `600 11px ${token('--e-font-family-base')}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    arcs.forEach((arc, index) => {
      const x = arc.x + Math.cos(angles[index]) * radius;
      const y = arc.y + Math.sin(angles[index]) * radius;
      ctx.beginPath();
      ctx.arc(x, y, 9, 0, Math.PI * 2);
      ctx.fillStyle = token('--e-color-surface');
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = token(TONE_TOKENS[sliceTone(index)]);
      ctx.stroke();
      ctx.fillStyle = token('--e-color-text');
      ctx.fillText(String(index + 1), x, y + 0.5);
    });
    ctx.restore();
  },
};

function buildPieConfig() {
  const dataset = props.datasets[0] ?? { data: [] };
  return {
    type: 'pie',
    data: {
      labels: props.labels,
      datasets: [
        {
          label: dataset.label,
          data: dataset.data,
          backgroundColor: dataset.data.map((value, index) => token(TONE_TOKENS[sliceTone(index)])),
          borderColor: token('--e-color-surface'),
          borderWidth: 2,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: still() ? false : { duration: 300 },
      layout: { padding: 24 },
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (item) => `${props.formatValue(item.raw)} (${share(item.dataIndex)})`,
          },
        },
      },
    },
    plugins: [sliceNumbers],
  };
}

function share(index) {
  const data = props.datasets[0]?.data ?? [];
  const total = data.reduce((sum, value) => sum + (value ?? 0), 0);
  if (!total) return '0%';
  const percent = ((data[index] ?? 0) / total) * 100;
  return percent > 0 && percent < 0.1 ? '<0.1%' : `${percent.toLocaleString('en-US', { maximumFractionDigits: 1 })}%`;
}

const slices = computed(() =>
  props.labels.map((label, index) => ({
    label,
    tone: sliceTone(index),
    value: props.formatValue(props.datasets[0]?.data[index] ?? null),
    share: share(index),
  })),
);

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
      animation: still() ? false : { duration: 300 },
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
  chart = new Chart(canvas.value, isPie.value ? buildPieConfig() : buildConfig());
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
      const detail = isPie.value ? share(index) : dataset.details?.[index];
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

    <!-- Escondida do leitor de tela: a tabela abaixo diz o mesmo. -->
    <ol v-if="isPie && !hideLegend" class="e-chart__legend" aria-hidden="true">
      <li v-for="(slice, index) in slices" :key="index">
        <span class="e-chart__marker" :style="{ borderColor: `var(${TONE_TOKENS[slice.tone]})` }">{{ index + 1 }}</span>
        <span class="e-chart__slice-label">{{ slice.label }}</span>
        <span class="e-chart__slice-value">{{ slice.value }} · {{ slice.share }}</span>
      </li>
    </ol>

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

.e-chart__legend {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: var(--e-space-2) var(--e-space-4);
  margin: var(--e-space-3) 0 0;
  padding: 0;
  list-style: none;
  font-family: var(--e-font-family-base);
  font-size: var(--e-font-size-sm);
  color: var(--e-color-text);

  li {
    display: flex;
    align-items: center;
    gap: var(--e-space-2);
    min-width: 0;
  }
}

.e-chart__marker {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.25rem;
  height: 1.25rem;
  border: 2px solid;
  border-radius: 50%;
  font-size: 0.6875rem;
  font-weight: 600;
}

.e-chart__slice-label {
  overflow-wrap: anywhere;
}

.e-chart__slice-value {
  color: var(--e-color-text-secondary);
  white-space: nowrap;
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
