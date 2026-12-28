<script setup>
import { computed, reactive, ref, shallowRef, watch } from 'vue';
import { apiErrorMessage } from '../../utils/apiErrorMessage';
import { reportField, reportOperators, reportSubject, validateReportDefinition } from '../../utils/report';
import ECard from '../../components/panel/ECard.vue';
import ECallout from '../../components/panel/ECallout.vue';
import EButton from '../../components/button/EButton.vue';
import EActionMenu from '../../components/overlay/EActionMenu.vue';
import EReportFilterValue from '../../components/data/EReportFilterValue.vue';
import EReportResult from '../../components/data/EReportResult.vue';
import { askedFilters, periodBody, periodDates, reportRoute, withAnswers } from './reportScreen';

/**
 * Um bloco da dashboard: executa o próprio relatório com o acesso de quem está vendo, sem depender dos outros. Sem
 * `period`, vale o período padrão do relatório. Filtro `askOnRun` é pedido aqui antes da primeira execução.
 */
const props = defineProps({
  /** `{ reportId, reportKey, status, report }` da API. */
  block: {
    type: Object,
    required: true,
  },
  catalog: {
    type: Object,
    default: null,
  },
  /** `ReportService` do produto. */
  service: {
    type: Object,
    required: true,
  },
  /** Nomes de rota do produto, pro link que abre o relatório. */
  names: {
    type: Object,
    required: true,
  },
  /** `{ from, to }` escolhido no topo, ou `null`. */
  period: {
    type: Object,
    default: null,
  },
  /** Ações do menu do bloco (`EActionMenu`). */
  actions: {
    type: Array,
    default: () => [],
  },
  /** Quem pode alterar a dashboard ganha o botão de remover no bloco sem relatório. */
  removable: {
    type: Boolean,
    default: false,
  },
});

const emit = defineEmits(['remove']);

const UNAVAILABLE = {
  NO_ACCESS: "You don't have access to this report",
  MISSING: 'This report no longer exists',
};

const report = computed(() => (props.block.status === 'OK' ? props.block.report : null));
const title = computed(() => report.value?.name ?? 'Unavailable report');
const definition = computed(() => report.value?.definition ?? null);
const subject = computed(() => reportSubject(props.catalog, definition.value?.subject));
const invalid = computed(() => report.value?.invalidFields ?? []);

const answers = reactive({});
const attempted = ref(false);
const running = ref(false);
const failure = ref('');
const result = shallowRef(null);
const output = ref('TABLE');
let request = 0;

const asked = computed(() =>
  askedFilters(definition.value)
    .map((item) => {
      const field = reportField(subject.value, item.filter.field);
      if (!field) return null;
      const operator = reportOperators(field.type).find((option) => option.value === item.filter.operator);
      return { ...item, field, label: `${field.label} ${operator?.label ?? ''}`.trim() };
    })
    .filter(Boolean),
);
const askedErrors = computed(() =>
  attempted.value
    ? validateReportDefinition(withAnswers(definition.value, answers), props.catalog, { forRun: true })
    : {},
);

async function run() {
  if (!definition.value || !subject.value || invalid.value.length) return;
  attempted.value = true;
  const filled = withAnswers(definition.value, answers);
  // Só o que foi perguntado é conferido aqui; o resto do relatório já foi validado ao gravar.
  const problems = validateReportDefinition(filled, props.catalog, { forRun: true });
  if (asked.value.some((item) => problems[`filters.${item.index}`])) return;
  const period = props.period ?? periodBody(periodDates(filled.defaultPeriod, new Date()));
  const id = ++request;
  running.value = true;
  failure.value = '';
  try {
    const response = await props.service.run({ definition: filled, period });
    if (id !== request) return;
    result.value = response;
    output.value = filled.output;
  } catch (error) {
    if (id !== request) return;
    result.value = null;
    failure.value = apiErrorMessage(error, 'Could not run the report. Try again.');
  } finally {
    if (id === request) running.value = false;
  }
}

// Sem nada a perguntar, executa sozinho; com pergunta, só depois que a pessoa rodou uma vez.
watch(
  [() => props.period?.from, () => props.period?.to, subject],
  () => {
    if (!asked.value.length || attempted.value) run();
  },
  { immediate: true },
);
</script>

<template>
  <ECard class="block">
    <article class="block__body" :aria-label="title">
      <header class="block__header">
        <slot name="handle" />
        <h3 class="block__title">
          <RouterLink v-if="report" :to="reportRoute(report, names)">{{ title }}</RouterLink>
          <template v-else>{{ title }}</template>
        </h3>
        <EActionMenu v-if="actions.length" title="Block" :label="`Actions for ${title}`" :items="actions" />
      </header>

      <template v-if="!report">
        <ECallout type="warning">{{ UNAVAILABLE[block.status] ?? UNAVAILABLE.MISSING }}</ECallout>
        <div v-if="removable && block.status === 'MISSING'">
          <EButton label="Remove block" type="secondary" outlined size="small" @click="emit('remove')" />
        </div>
      </template>

      <ECallout v-else-if="invalid.length" type="warning">
        Some fields of this report are no longer available: {{ invalid.join(', ') }}.
      </ECallout>

      <template v-else>
        <form v-if="asked.length" class="block__filters" novalidate @submit.prevent="run">
          <EReportFilterValue
            v-for="item in asked"
            :key="item.key"
            :model-value="answers[item.key] ?? item.filter.values ?? []"
            :field="item.field"
            :operator="item.filter.operator"
            :label="item.label"
            :error="askedErrors[`filters.${item.index}`]"
            @update:model-value="answers[item.key] = $event"
          />
          <EButton
            label="Run"
            prepend-icon="play_arrow"
            type="secondary"
            outlined
            size="small"
            :loading="running"
            loading-label="Running…"
            @click="run"
          />
        </form>

        <template v-if="failure">
          <ECallout type="danger" role="alert">{{ failure }}</ECallout>
          <div><EButton label="Try again" type="secondary" outlined size="small" @click="run" /></div>
        </template>

        <EReportResult
          v-else-if="running || result"
          embedded
          :page-size="10"
          :result="result"
          :catalog="catalog"
          :subject="definition.subject"
          :output="output"
          :title="title"
          :loading="running"
        />
      </template>
    </article>
  </ECard>
</template>

<style scoped>
.block {
  height: 100%;
  min-width: 0;
}

.block__body,
.block__filters {
  display: flex;
  flex-direction: column;
  gap: var(--e-space-3);
  min-width: 0;
}

.block__filters {
  align-items: stretch;
}

.block__header {
  display: flex;
  align-items: center;
  gap: var(--e-space-2);
}

.block__title {
  flex: 1;
  min-width: 0;
  margin: 0;
  color: var(--e-color-text);
  font-size: var(--e-font-size-md);
  font-weight: var(--e-font-weight-semibold);
  overflow-wrap: anywhere;
}

.block__title a {
  color: inherit;
  text-decoration: none;
}

.block__title a:hover,
.block__title a:focus-visible {
  color: var(--e-color-primary);
  text-decoration: underline;
}
</style>
