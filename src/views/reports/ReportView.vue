<script setup>
import { computed, reactive, ref, shallowRef, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { apiErrorMessage } from '../../utils/apiErrorMessage';
import { saveFile } from '../../utils/fileHelper';
import {
  createReportDefinition,
  reportField,
  reportOperators,
  reportSubject,
  validateReportDefinition,
} from '../../utils/report';
import { usePermission } from '../../composables/permission';
import { useToast } from '../../composables/toast';
import EHeader from '../../components/misc/EHeader.vue';
import ECard from '../../components/panel/ECard.vue';
import EEmptyState from '../../components/panel/EEmptyState.vue';
import ECallout from '../../components/panel/ECallout.vue';
import EButton from '../../components/button/EButton.vue';
import EInputDate from '../../components/form/EInputDate.vue';
import EReportBuilder from '../../components/data/EReportBuilder.vue';
import EReportFilterValue from '../../components/data/EReportFilterValue.vue';
import EReportResult from '../../components/data/EReportResult.vue';
import EReportPrint from '../../components/data/EReportPrint.vue';
import ReportSaveModal from './ReportSaveModal.vue';
import ReportShareModal from './ReportShareModal.vue';
import {
  askedFilters,
  periodBody,
  periodDates,
  queryChanged,
  reportFileName,
  reportRoute,
  visibilityText,
  withAnswers,
} from './reportScreen';
import { useReportActions } from './useReportActions';

/**
 * Um relatório de um produto: novo (`<módulo>.reports.create`), salvo (`.view`) ou padrão (`.standard`). O montador e o resultado são
 * os da vue-base; a tela busca o catálogo, pede o período e os filtros `askOnRun`, executa, exporta e grava. O que
 * não é do usuário (ou é padrão) abre só para leitura: dá pra executar, exportar e clonar. Ao abrir um relatório
 * sem nada a perguntar, já executa.
 */
const props = defineProps({
  /** O que muda por produto, montado pelo `reportRoutes`: `{ service, names, permissions }`. */
  config: {
    type: Object,
    required: true,
  },
});

const { names, permissions } = props.config;
const route = useRoute();
const router = useRouter();
const toast = useToast();
const { hasPermission } = usePermission();
const service = new props.config.service();
const { cloneReport, deleteReport } = useReportActions(service);

const catalog = shallowRef(null);
const report = shallowRef(null);
const definition = ref(null);
const loading = ref(true);
const loadError = ref('');
const notFound = ref(false);

const period = ref([]);
const answers = reactive({});
// Os erros só aparecem depois da primeira tentativa de executar ou salvar (ou num relatório com campo inválido).
const attempted = ref(false);
const running = ref(false);
// Formato sendo baixado (`csv` ou `xlsx`), ou vazio.
const exporting = ref('');
const runError = ref('');
const result = shallowRef(null);
const ran = shallowRef(null);
// Período da execução à mostra: é o que a folha impressa diz, mesmo que o campo já tenha mudado.
const ranPeriod = shallowRef(null);
const saving = ref(false);
const sharing = ref(false);
let request = 0;

const current = computed(() => definition.value ?? createReportDefinition());
const subject = computed(() => reportSubject(catalog.value, current.value.subject));
const isNew = computed(() => route.name === names.create);
const editable = computed(() =>
  isNew.value ? hasPermission(permissions.CREATE) : !!report.value?.canEdit && hasPermission(permissions.UPDATE),
);
const canShare = computed(() => !!report.value?.canEdit && hasPermission(permissions.UPDATE));
const canClone = computed(() => !!report.value && hasPermission(permissions.CREATE));
const canDelete = computed(() => !!report.value?.canDelete && hasPermission(permissions.DELETE));

const title = computed(() => (isNew.value ? 'New report' : (report.value?.name ?? 'Report')));
const subTitle = computed(() => {
  const saved = report.value;
  if (isNew.value) return 'Not saved yet';
  if (!saved) return '';
  if (!saved.id) return 'Standard report · read only, clone it to change';
  if (saved.canEdit) return visibilityText(saved);
  return `By ${saved.ownerName} · read only, clone it to change`;
});
const invalidFields = computed(() => report.value?.invalidFields ?? []);
const errors = computed(() =>
  attempted.value || invalidFields.value.length ? validateReportDefinition(current.value, catalog.value) : {},
);

const asked = computed(() =>
  askedFilters(current.value)
    .map((item) => {
      const field = reportField(subject.value, item.filter.field);
      if (!field) return null;
      const operator = reportOperators(field.type).find((option) => option.value === item.filter.operator);
      return { ...item, field, label: `${field.label} ${operator?.label ?? ''}`.trim() };
    })
    .filter(Boolean),
);
const askedErrors = computed(() =>
  attempted.value ? validateReportDefinition(withAnswers(current.value, answers), catalog.value, { forRun: true }) : {},
);
const periodError = computed(() => (attempted.value && !periodBody(period.value) ? 'Choose the period.' : ''));
const outdated = computed(() => !!ran.value && queryChanged(ran.value, withAnswers(current.value, answers)));
// Trocar só a forma de mostrar vale na hora; mudando a consulta, o resultado fica como foi executado.
const output = computed(() => (outdated.value ? ran.value.output : current.value.output));

watch(
  () => current.value.defaultPeriod,
  (value) => (period.value = periodDates(value, new Date())),
);

function reset() {
  Object.keys(answers).forEach((key) => delete answers[key]);
  attempted.value = false;
  running.value = false;
  runError.value = '';
  result.value = null;
  ran.value = null;
  report.value = null;
  definition.value = null;
  loadError.value = '';
  notFound.value = false;
}

async function load() {
  // Depois do primeiro "Save" de um relatório novo a rota muda para o que já está na tela.
  if (route.name === names.view && String(report.value?.id) === route.params.reportId) return;
  const id = ++request;
  reset();
  loading.value = true;
  try {
    const [loadedCatalog, saved] = await Promise.all([catalog.value ?? service.getCatalog(), find()]);
    if (id !== request) return;
    catalog.value = loadedCatalog;
    if (saved === undefined) {
      notFound.value = true;
      return;
    }
    report.value = saved;
    definition.value = saved?.definition ?? null;
    period.value = periodDates(current.value.defaultPeriod, new Date());
    if (saved && !asked.value.length && !invalidFields.value.length) run({ silent: true });
  } catch (error) {
    if (id !== request) return;
    if (error?.response?.status === 404) notFound.value = true;
    else loadError.value = apiErrorMessage(error, 'Could not load the report. Try again.');
  } finally {
    if (id === request) loading.value = false;
  }
}

/** O relatório da rota; `null` num novo e `undefined` quando o padrão não existe. */
async function find() {
  if (route.name === names.view) return service.getReport(route.params.reportId);
  if (route.name === names.standard) {
    return (await service.getSaved()).standard.find((item) => item.key === route.params.key);
  }
  return null;
}

watch(
  () => [route.name, route.params.reportId, route.params.key],
  () => {
    if ([names.create, names.view, names.standard].includes(route.name)) load();
  },
  { immediate: true },
);

/** `{ definition, period }` da execução, ou `null` (com os erros à mostra) se falta alguma coisa. */
function runBody() {
  attempted.value = true;
  const body = { definition: withAnswers(current.value, answers), period: periodBody(period.value) };
  const problems = validateReportDefinition(body.definition, catalog.value, { forRun: true });
  return body.period && !Object.keys(problems).length ? body : null;
}

async function run({ silent = false } = {}) {
  const body = runBody();
  // Na execução automática de um relatório que não fecha, não acusa o que a pessoa ainda não tentou.
  if (silent) attempted.value = false;
  if (!body) return;
  const id = request;
  running.value = true;
  runError.value = '';
  try {
    const response = await service.run(body);
    if (id !== request) return;
    result.value = response;
    ran.value = body.definition;
    ranPeriod.value = body.period;
  } catch (error) {
    if (id !== request) return;
    result.value = null;
    ran.value = null;
    runError.value = apiErrorMessage(error, 'Could not run the report. Try again.');
  } finally {
    if (id === request) running.value = false;
  }
}

async function exportFile(format) {
  const body = runBody();
  if (!body) return;
  exporting.value = format;
  runError.value = '';
  try {
    const { blob, truncated } = await service.runFile(format, body);
    saveFile(blob, reportFileName(report.value?.name, format));
    if (truncated) {
      toast.warn(
        `The file was cut at ${catalog.value.maxRows.toLocaleString('en-US')} rows. Narrow the period or add filters.`,
        'Incomplete export',
      );
    }
  } catch (error) {
    runError.value = apiErrorMessage(error, 'Could not export the report. Try again.');
  } finally {
    exporting.value = '';
  }
}

function save() {
  attempted.value = true;
  if (Object.keys(validateReportDefinition(current.value, catalog.value)).length) {
    toast.error('Fix the highlighted parts of the report before saving.', 'Not saved');
    return;
  }
  saving.value = true;
}

// Rejeita para o modal mostrar a mensagem.
async function persist({ name, description }) {
  const saved = report.value;
  const body = {
    name,
    description,
    definition: current.value,
    visibility: saved?.visibility ?? 'PRIVATE',
    sharedWith: saved?.sharedWith ?? [],
  };
  const stored = saved ? await service.updateReport(saved.id, body) : await service.createReport(body);
  report.value = stored;
  definition.value = stored.definition;
  toast.success(`"${stored.name}" was saved.`, 'Report saved');
  if (!saved) await router.replace(reportRoute(stored, names));
}

async function clone() {
  const copy = await cloneReport(report.value);
  if (copy) router.push(reportRoute(copy, names));
}

const toList = () => router.push({ name: names.list });
</script>

<template>
  <div class="report-page">
    <EHeader :title="title" :sub-title="subTitle" with-back-link :go-back="toList">
      <template v-if="!loading && !notFound && !loadError" #actions>
        <EButton v-if="canDelete" label="Delete" type="danger" outlined @click="deleteReport(report, toList)" />
        <EButton v-if="canShare" label="Share" prepend-icon="share" type="secondary" outlined @click="sharing = true" />
        <EButton v-if="canClone" label="Clone" prepend-icon="content_copy" type="secondary" outlined @click="clone" />
        <EButton
          label="Export CSV"
          prepend-icon="download"
          type="secondary"
          outlined
          :disabled="!subject || !!exporting"
          :loading="exporting === 'csv'"
          loading-label="Exporting…"
          @click="exportFile('csv')"
        />
        <EButton
          label="Export Excel"
          prepend-icon="table_view"
          type="secondary"
          outlined
          :disabled="!subject || !!exporting"
          :loading="exporting === 'xlsx'"
          loading-label="Exporting…"
          @click="exportFile('xlsx')"
        />
        <EReportPrint
          :result="running ? null : result"
          :catalog="catalog"
          :definition="ran"
          :period="ranPeriod"
          :output="output"
          :title="title"
        />
        <EButton v-if="editable" label="Save" prepend-icon="save" @click="save" />
      </template>
    </EHeader>

    <ECard v-if="notFound">
      <EEmptyState
        icon="search_off"
        title="Report not found"
        description="It was deleted or is no longer shared with you."
      >
        <EButton label="Back to reports" type="secondary" outlined @click="toList" />
      </EEmptyState>
    </ECard>

    <ECard v-else-if="loadError">
      <EEmptyState icon="error" title="Could not open the report" :description="loadError">
        <EButton label="Try again" type="secondary" outlined @click="load" />
      </EEmptyState>
    </ECard>

    <template v-else>
      <ECallout v-if="invalidFields.length" type="warning" role="alert" title="Some fields are no longer available">
        This report uses: {{ invalidFields.join(', ') }}.
        {{ editable ? 'Remove them to run and save it.' : 'It cannot run until its owner removes them.' }}
      </ECallout>

      <EReportBuilder
        v-model="definition"
        :catalog="catalog"
        :errors="errors"
        :loading="loading"
        :disabled="!editable"
      />

      <ECard v-if="!loading && subject">
        <form class="run" aria-label="Run the report" novalidate @submit.prevent="run()">
          <div class="run__fields">
            <EInputDate id="report-run-period" v-model="period" label="Period" range required :error="periodError" />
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
          </div>
          <div class="run__actions">
            <p class="run__hint">You see only the data you have access to.</p>
            <EButton
              label="Run report"
              prepend-icon="play_arrow"
              :loading="running"
              loading-label="Running…"
              @click="run()"
            />
          </div>
        </form>
      </ECard>

      <ECallout v-if="runError" type="danger" role="alert">{{ runError }}</ECallout>
      <ECallout v-if="outdated && !running" type="info" role="status">
        The query changed. Run the report again to update the result.
      </ECallout>

      <EReportResult
        v-if="!loading && (running || result)"
        :result="result"
        :catalog="catalog"
        :subject="ran?.subject ?? current.subject"
        :output="output"
        :title="title"
        :loading="running"
      />
    </template>

    <ReportSaveModal
      v-model:visible="saving"
      :name="report?.name"
      :description="report?.description ?? ''"
      :submit="persist"
    />
    <ReportShareModal
      :service="service"
      v-model:visible="sharing"
      :report="report"
      :can-publish="catalog?.canPublish"
      @shared="report = $event"
    />
  </div>
</template>

<style scoped>
.report-page {
  display: flex;
  flex-direction: column;
  gap: var(--e-space-4);
  min-width: 0;
}

.run {
  display: flex;
  flex-direction: column;
  gap: var(--e-space-4);
}

.run__fields {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 15rem), 1fr));
  align-items: start;
  gap: var(--e-space-3);
}

.run__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--e-space-3);
}

.run__hint {
  margin: 0;
  color: var(--e-color-text-secondary);
  font-size: var(--e-font-size-sm);
}
</style>
