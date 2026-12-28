<script setup>
import { computed, ref, watch } from 'vue';
import EButton from '../button/EButton.vue';
import ECallout from '../panel/ECallout.vue';
import ECard from '../panel/ECard.vue';
import EEmptyState from '../panel/EEmptyState.vue';
import EStatCard from '../panel/EStatCard.vue';
import EChart from './EChart.vue';
import ETable from './ETable.vue';
import {
  buildReportChart,
  buildReportPie,
  buildReportTable,
  formatReportNumber,
  formatReportValue,
  reportSubject,
} from '../../utils/report';

/**
 * EReportResult — mostra o resultado de um relatório como tabela (paginada no navegador), barras, linhas, pizza ou
 * número único. Quando o resultado não cabe no tipo pedido (séries demais pros tons do gráfico, sem agrupamento, mais
 * de um número, pizza que não seja de uma contagem ou soma por um campo), mostra a tabela e diz por quê. Avisa quando a API cortou as linhas (`truncated`).
 *
 * @example
 * <EReportResult :result="result" :catalog="catalog" :subject="definition.subject" :output="definition.output" />
 */
const props = defineProps({
  /** Resposta de `POST /run` (`{ columns, rows, truncated }`); `null` = ainda não executado. */
  result: {
    type: Object,
    default: null,
  },

  /** Catálogo da API — usado pros rótulos de enum e pro limite de linhas. */
  catalog: {
    type: Object,
    default: null,
  },

  /** Chave do assunto do resultado (`definition.subject`). */
  subject: {
    type: String,
    default: null,
  },

  /**
   * Tipo de saída (`definition.output`).
   * @values 'TABLE' | 'BAR' | 'LINE' | 'PIE' | 'NUMBER'
   */
  output: {
    type: String,
    default: 'TABLE',
    validator: (value) => ['TABLE', 'BAR', 'LINE', 'PIE', 'NUMBER'].includes(value),
  },

  /** Nome do relatório: nomeia o gráfico pro leitor de tela. */
  title: {
    type: String,
    default: 'Report result',
  },

  /** Executando: mostra skeletons. */
  loading: {
    type: Boolean,
    default: false,
  },

  /** Linhas por página da tabela. */
  pageSize: {
    type: Number,
    default: 50,
  },
});

const catalogSubject = computed(() => reportSubject(props.catalog, props.subject));
const rows = computed(() => props.result?.rows ?? []);

const number = computed(() => {
  if (props.output !== 'NUMBER') return null;
  const columns = props.result?.columns ?? [];
  if (columns.length !== 1 || columns[0].role !== 'VALUE' || rows.value.length > 1) return null;
  return { label: columns[0].label, value: formatReportValue(rows.value[0]?.[0], columns[0]) };
});

const CHARTS = {
  BAR: { type: 'bar', build: buildReportChart },
  LINE: { type: 'line', build: buildReportChart },
  PIE: { type: 'pie', build: buildReportPie },
};
const chart = computed(() => CHARTS[props.output]?.build(props.result, catalogSubject.value) ?? null);
const formatAxis = computed(() => {
  const unit = chart.value?.unit;
  return (value) => formatReportNumber(value, unit);
});

const fallback = computed(() => {
  if (props.output === 'NUMBER' && !number.value) return 'This result has more than one number.';
  return chart.value?.reason ?? '';
});

const showTable = computed(() => props.output === 'TABLE' || !!fallback.value);
const table = computed(() => buildReportTable(props.result, catalogSubject.value));

const page = ref(0);
watch(
  () => props.result,
  () => (page.value = 0),
);
const pageCount = computed(() => Math.max(1, Math.ceil(table.value.rows.length / props.pageSize)));
const pageRows = computed(() => table.value.rows.slice(page.value * props.pageSize, (page.value + 1) * props.pageSize));
const range = computed(() => {
  const first = page.value * props.pageSize + 1;
  return `${first}–${first + pageRows.value.length - 1} of ${table.value.rows.length.toLocaleString('en-US')}`;
});
</script>

<template>
  <div class="e-report-result" :aria-busy="loading">
    <ECard v-if="loading" loading />

    <ECard v-else-if="!result">
      <EEmptyState icon="query_stats" title="No result yet" description="Run the report to see the data." />
    </ECard>

    <ECard v-else-if="!rows.length && !number">
      <EEmptyState title="No records found" description="Try another period or other filters." />
    </ECard>

    <template v-else>
      <ECallout v-if="result.truncated" type="warning" role="alert">
        The result was cut at {{ (catalog?.maxRows ?? rows.length).toLocaleString('en-US') }} rows. Narrow the period or
        add filters.
      </ECallout>

      <EStatCard v-if="number" :label="number.label" :value="number.value" />

      <ECard v-else>
        <ECallout v-if="fallback" type="info">{{ fallback }} Showing a table instead.</ECallout>

        <EChart
          v-if="!showTable"
          :type="CHARTS[output].type"
          :title="title"
          :labels="chart.labels"
          :datasets="chart.datasets"
          :show-legend="chart.split"
          :stacked="output === 'BAR' && chart.stacked"
          :format-value="formatAxis"
          height="320px"
        />

        <template v-else>
          <ETable
            :table-headers="table.headers"
            :items="pageRows"
            :stateful="false"
            :load-on-init="false"
            :paginator="false"
            :render-result-text-header="false"
            hide-actions
            card-transparent
            card-flush
          />

          <nav v-if="pageCount > 1" class="e-report-result__pager" aria-label="Result pages">
            <span aria-live="polite">{{ range }}</span>
            <EButton
              icon="chevron_left"
              label="Previous page"
              size="small"
              type="secondary"
              ghost
              :disabled="page === 0"
              @click="page -= 1"
            />
            <EButton
              icon="chevron_right"
              label="Next page"
              size="small"
              type="secondary"
              ghost
              :disabled="page >= pageCount - 1"
              @click="page += 1"
            />
          </nav>
        </template>
      </ECard>
    </template>
  </div>
</template>

<style lang="scss" scoped>
.e-report-result {
  font-family: var(--e-font-family-base);
  display: flex;
  flex-direction: column;
  gap: var(--e-space-4);
  min-width: 0;
}

.e-report-result__pager {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: var(--e-space-2);
  font-size: var(--e-font-size-sm);
  color: var(--e-color-text-secondary);
}
</style>
