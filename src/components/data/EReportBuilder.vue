<script setup>
import { computed, ref, watch } from 'vue';
import { VueDraggable } from 'vue-draggable-plus';
import EButton from '../button/EButton.vue';
import EIcon from '../icon/EIcon.vue';
import ECard from '../panel/ECard.vue';
import EEmptyState from '../panel/EEmptyState.vue';
import EActionMenu from '../overlay/EActionMenu.vue';
import ESelect from '../form/ESelect.vue';
import ERadioButtonGroup from '../form/ERadioButtonGroup.vue';
import EReportCondition from './EReportCondition.vue';
import { useFormDisabled } from '../../composables/formDisabled';
import {
  REPORT_AGGREGATIONS,
  REPORT_COUNT,
  REPORT_DIRECTIONS,
  REPORT_GRANULARITIES,
  REPORT_MAX_GROUPS,
  REPORT_MAX_HAVING,
  REPORT_OUTPUTS,
  REPORT_PERIODS,
  createReportDefinition,
  isDateType,
  normalizeReportDefinition,
  reportColumns,
  reportField,
  reportHavingField,
  reportHavingOperators,
  reportOperators,
  reportSubject,
  reportValueKey,
  reportValueLabel,
} from '../../utils/report';

/**
 * EReportBuilder — montador de uma consulta de relatório: assunto, lista de campos e as zonas **Group by** (até 2),
 * **Values**, **Result filters** (só com agrupamento: filtra o resultado depois de agrupar), **Filters** e **Sort** (no
 * modo lista de registros, **Columns** no lugar de Group by e Values), além do tipo de saída e do período padrão. Os campos vão pras zonas arrastando ou pelo botão "+" de cada campo (teclado);
 * dentro da zona a ordem muda arrastando pela alça ou pelas setas. Não chama a API nem valida sozinho: passe em
 * `errors` o que `validateReportDefinition` devolver.
 *
 * @example
 * <EReportBuilder v-model="definition" :catalog="catalog" :errors="errors" />
 */
const props = defineProps({
  /** Catálogo da API (`{ subjects: [{ key, label, fields }] }`). */
  catalog: {
    type: Object,
    default: null,
  },

  /** Erros por parte da definição, no formato de `validateReportDefinition` (`{ subject, values, 'filters.0', ... }`). */
  errors: {
    type: Object,
    default: () => ({}),
  },

  /** Catálogo ou relatório carregando: mostra skeletons. */
  loading: {
    type: Boolean,
    default: false,
  },

  /** Só leitura (ex.: relatório de outra pessoa). Dentro de um `EForm` em `VIEW` já vem desabilitado. */
  disabled: {
    type: Boolean,
    default: false,
  },
});

/** A definição da consulta (`null` = nova). Nunca é alterada no lugar: cada mudança emite um objeto novo. */
const model = defineModel({ type: Object, default: null });

const formDisabled = useFormDisabled();
const isDisabled = computed(() => props.disabled || formDisabled.value);

// Definição gravada antes do filtro pelo resultado vem sem `having` (ou com `null`).
const definition = computed(() => ({
  ...createReportDefinition(),
  ...model.value,
  having: model.value?.having ?? [],
}));
const subject = computed(() => reportSubject(props.catalog, definition.value.subject));
const subjectOptions = computed(() =>
  (props.catalog?.subjects ?? []).map((item) => ({ value: item.key, label: item.label })),
);
const columns = computed(() => reportColumns(definition.value, subject.value));

// ---- resumo (agrupa e calcula) ou lista de registros ----

const MODES = [
  { value: 'SUMMARY', label: 'Summary' },
  { value: 'LIST', label: 'List of records' },
];
const chosenMode = ref('SUMMARY');
// Com colunas ou valores na definição, o modo é o dela; vazia, vale a escolha da pessoa.
watch(
  definition,
  (value) => {
    if (value.columns.length) chosenMode.value = 'LIST';
    else if (value.values.length || value.groupBy.length) chosenMode.value = 'SUMMARY';
  },
  { immediate: true },
);
const mode = computed({
  get: () => chosenMode.value,
  set: (value) => {
    chosenMode.value = value;
    if (value === 'LIST') patch({ groupBy: [], values: [], output: 'TABLE' });
    else patch({ columns: [] });
  },
});

function patch(changes) {
  model.value = normalizeReportDefinition({ ...definition.value, ...changes }, subject.value);
}

function changeSubject(key) {
  if (key === definition.value.subject) return;
  model.value = { ...createReportDefinition(key), defaultPeriod: definition.value.defaultPeriod };
}

// ---- campos ----

const COUNT_ENTRY = '__count';
const TYPE_LABELS = { TEXT: 'text', NUMBER: 'number', DATE: 'date', DATETIME: 'date', BOOLEAN: 'yes/no', ENUM: 'list' };

const entries = computed(() => {
  if (!subject.value) return [];
  const count = mode.value === 'SUMMARY' ? [{ key: COUNT_ENTRY, label: 'Count of records', type: null }] : [];
  return [...count, ...subject.value.fields];
});

const usedAggregations = (key) =>
  definition.value.values.filter((value) => value.field === key).map((value) => value.aggregation);
const freeAggregations = (field) =>
  (field.aggregations ?? []).filter((aggregation) => !usedAggregations(field.key).includes(aggregation));

/** Item novo de uma zona a partir de um campo da lista, ou `null` se a zona não aceita esse campo. */
function createItem(zone, key, aggregation) {
  // Filtro de resultado não nasce de um campo: só do "+" da própria zona, sobre uma coluna de valor.
  if (zone === 'having') return null;
  const current = definition.value;
  if (key === COUNT_ENTRY) {
    const counted = current.values.some((value) => !value.field);
    if (zone === 'values' && !counted) return { aggregation: REPORT_COUNT, field: null };
    if (zone === 'sort' && counted && !current.sort.some((item) => item.key === REPORT_COUNT))
      return { key: REPORT_COUNT, direction: 'ASC' };
    return null;
  }

  const field = reportField(subject.value, key);
  if (!field) return null;

  if (zone === 'groupBy') {
    const full = current.groupBy.length >= REPORT_MAX_GROUPS;
    if (mode.value !== 'SUMMARY' || !field.groupable || full || current.groupBy.some((group) => group.field === key))
      return null;
    return isDateType(field.type) ? { field: key, granularity: 'MONTH' } : { field: key };
  }
  if (zone === 'values') {
    const chosen = aggregation ?? freeAggregations(field)[0];
    return mode.value === 'SUMMARY' && chosen ? { aggregation: chosen, field: key } : null;
  }
  if (zone === 'columns') {
    return mode.value === 'LIST' && !current.columns.includes(key) ? key : null;
  }
  if (zone === 'filters') {
    if (!field.filterable) return null;
    const operator = reportOperators(field.type)[0]?.value;
    return { field: key, operator, values: field.type === 'BOOLEAN' ? ['true'] : [], askOnRun: false };
  }
  const sortable = columns.value.some((column) => column.key === key) && !current.sort.some((item) => item.key === key);
  return sortable ? { key, direction: 'ASC' } : null;
}

function add(zone, key, aggregation) {
  const item = createItem(zone, key, aggregation);
  if (item !== null) patch({ [zone]: [...definition.value[zone], item] });
}

function addSort(key) {
  patch({ sort: [...definition.value.sort, { key, direction: 'ASC' }] });
}

function addHaving(key) {
  const operator = reportHavingOperators(reportHavingField(key, subject.value)?.type)[0]?.value;
  if (operator) patch({ having: [...definition.value.having, { key, operator, values: [], askOnRun: false }] });
}

const ZONE_TITLES = {
  groupBy: 'Group by',
  values: 'Values',
  columns: 'Columns',
  having: 'Result filters',
  filters: 'Filters',
  sort: 'Sort',
};
const zoneKeys = computed(() => {
  if (mode.value === 'LIST') return ['columns', 'filters', 'sort'];
  const having = definition.value.groupBy.length ? ['having'] : [];
  return ['groupBy', 'values', ...having, 'filters', 'sort'];
});
// Zonas de condições: o campo pode repetir e a ordem não importa (sem alça nem setas).
const isConditionZone = (zone) => zone === 'filters' || zone === 'having';

function fieldActions(entry) {
  return zoneKeys.value.flatMap((zone) => {
    if (zone === 'values' && entry.key !== COUNT_ENTRY) {
      return freeAggregations(entry).map((aggregation) => ({
        label: `Values: ${REPORT_AGGREGATIONS[aggregation] ?? aggregation}`,
        onClick: () => add(zone, entry.key, aggregation),
      }));
    }
    return createItem(zone, entry.key) === null
      ? []
      : [{ label: ZONE_TITLES[zone], onClick: () => add(zone, entry.key) }];
  });
}

const sortActions = computed(() =>
  columns.value
    .filter((column) => !definition.value.sort.some((item) => item.key === column.key))
    .map((column) => ({ label: column.label, onClick: () => addSort(column.key) })),
);

// Pode repetir o mesmo valor (ex.: maior que 10 e menor que 50 em duas condições).
const havingActions = computed(() =>
  definition.value.having.length >= REPORT_MAX_HAVING
    ? []
    : definition.value.values
        .filter((value) => reportHavingField(reportValueKey(value), subject.value))
        .map((value) => ({
          label: reportValueLabel(value, subject.value),
          onClick: () => addHaving(reportValueKey(value)),
        })),
);

/** O "+" do título de uma zona, ou `null` se ela não tem (ou não há o que acrescentar). */
function zoneMenu(zone) {
  if (zone === 'sort' && sortActions.value.length)
    return { title: 'Sort by', label: 'Add sort', items: sortActions.value };
  if (zone === 'having' && havingActions.value.length)
    return { title: 'Filter the result by', label: 'Add result filter', items: havingActions.value };
  return null;
}

// ---- zonas ----

const EMPTY_TEXTS = {
  groupBy: 'Drop up to 2 fields here. The first one is the horizontal axis of a chart.',
  values: 'Drop "Count of records" or a number here.',
  columns: 'Drop the fields to list.',
  having: 'Filters the result after grouping, e.g. only groups with more than 10 records. Add one with the + button.',
  filters: 'Drop a field to filter by it.',
  sort: 'Drop a field of the result to sort by it.',
};

const fieldLabel = (key) => reportField(subject.value, key)?.label ?? `Unknown field: ${key}`;

function describe(zone, data) {
  if (zone === 'values') return { id: reportValueKey(data), label: reportValueLabel(data, subject.value) };
  if (zone === 'columns') return { id: data, label: fieldLabel(data) };
  if (zone === 'having') {
    const column = columns.value.find((item) => item.key === data.key);
    return { id: data.key, label: column?.label ?? data.key };
  }
  if (zone === 'sort') {
    const column = columns.value.find((item) => item.key === data.key);
    return { id: data.key, label: column?.label ?? data.key };
  }
  return { id: data.field, label: fieldLabel(data.field) };
}

const zones = computed(() =>
  zoneKeys.value.map((key) => ({
    key,
    title: ZONE_TITLES[key],
    error: props.errors[key],
    menu: zoneMenu(key),
    items: definition.value[key].map((data, index) => {
      const { id, label } = describe(key, data);
      // Condições podem repetir o campo, e a chave não pode mudar enquanto se digita o valor.
      return { id: isConditionZone(key) ? `${index}-${id}` : id, label, data, index };
    }),
  })),
);

/** Novo conteúdo de uma zona vindo do arrastar: itens movidos e/ou um campo solto da lista. */
function setZone(zone, list) {
  const next = list.map((item) => (item.added ? createItem(zone, item.added) : item.data)).filter((x) => x !== null);
  patch({ [zone]: next });
}

const cloneEntry = (entry) => ({ added: entry.key });

const groups = {
  source: { name: 'e-report', pull: 'clone', put: false },
};
const zoneGroup = (zone) => ({
  name: 'e-report',
  pull: false,
  put: (to, from, element) => !!element.dataset.field && createItem(zone, element.dataset.field) !== null,
});

function update(zone, index, changes) {
  patch({ [zone]: definition.value[zone].map((item, i) => (i === index ? { ...item, ...changes } : item)) });
}

function remove(zone, index) {
  patch({ [zone]: definition.value[zone].filter((item, i) => i !== index) });
}

function move(zone, index, step) {
  const list = [...definition.value[zone]];
  list.splice(index + step, 0, ...list.splice(index, 1));
  patch({ [zone]: list });
}

const aggregationOptions = (value) =>
  (reportField(subject.value, value.field)?.aggregations ?? [])
    .filter((aggregation) => aggregation === value.aggregation || !usedAggregations(value.field).includes(aggregation))
    .map((aggregation) => ({ value: aggregation, label: REPORT_AGGREGATIONS[aggregation] ?? aggregation }));

/** Campo (ou coluna de valor) de uma condição; `null` se saiu do catálogo. */
const conditionField = (zone, data) =>
  zone === 'having' ? reportHavingField(data.key, subject.value) : reportField(subject.value, data.field);
const conditionOperators = (zone, type) => (zone === 'having' ? reportHavingOperators(type) : reportOperators(type));
const isDateGroup = (group) => isDateType(reportField(subject.value, group.field)?.type);

const outputOptions = computed(() =>
  mode.value === 'LIST' ? REPORT_OUTPUTS.filter((output) => output.value === 'TABLE') : REPORT_OUTPUTS,
);
</script>

<template>
  <div class="e-report-builder">
    <div class="e-report-builder__layout">
      <ECard :loading="loading" class="e-report-builder__side">
        <ESelect
          id="report-subject"
          :model-value="definition.subject"
          label="Subject"
          :options="subjectOptions"
          :show-clear="false"
          :error="errors.subject"
          :disabled="isDisabled"
          @update:model-value="changeSubject"
        />

        <template v-if="subject">
          <div>
            <h3 class="e-report-builder__heading">Fields</h3>
            <p class="e-report-builder__hint">Drag a field or use its + button.</p>
          </div>
          <VueDraggable
            :model-value="[...entries]"
            tag="ul"
            class="e-report-builder__fields"
            :group="groups.source"
            :sort="false"
            :clone="cloneEntry"
            :disabled="isDisabled"
            filter=".e-action-menu"
            :prevent-on-filter="false"
          >
            <li v-for="entry in entries" :key="entry.key" class="e-report-builder__field" :data-field="entry.key">
              <EIcon icon="drag_indicator" size="small" class="e-report-builder__grip" aria-hidden="true" />
              <span class="e-report-builder__name">{{ entry.label }}</span>
              <span v-if="entry.type" class="e-report-builder__type">{{ TYPE_LABELS[entry.type] }}</span>
              <EActionMenu
                icon="add"
                title="Add to"
                :label="`Add ${entry.label}`"
                :items="fieldActions(entry)"
                :disabled="isDisabled"
              />
            </li>
          </VueDraggable>
        </template>
      </ECard>

      <ECard :loading="loading" class="e-report-builder__main">
        <EEmptyState
          v-if="!subject"
          icon="query_stats"
          title="Choose a subject"
          description="The subject says what the report is about and which fields it has."
        />

        <template v-else>
          <ERadioButtonGroup
            v-model="mode"
            aria-label="Kind of report"
            segmented
            :options="MODES"
            :disabled="isDisabled"
          />

          <section v-for="zone in zones" :key="zone.key" class="e-report-builder__zone" :data-zone="zone.key">
            <div class="e-report-builder__zone-header">
              <h3 class="e-report-builder__heading">{{ zone.title }}</h3>
              <EActionMenu
                v-if="zone.menu"
                icon="add"
                :title="zone.menu.title"
                :label="zone.menu.label"
                :items="zone.menu.items"
                :disabled="isDisabled"
              />
            </div>

            <VueDraggable
              :model-value="[...zone.items]"
              tag="ul"
              class="e-report-builder__drop"
              :class="{ 'e-report-builder__drop--error': zone.error }"
              :group="zoneGroup(zone.key)"
              :sort="!isConditionZone(zone.key)"
              draggable=".e-report-builder__item"
              handle=".e-report-builder__grip"
              :disabled="isDisabled"
              @update:model-value="setZone(zone.key, $event)"
            >
              <li v-for="item in zone.items" :key="item.id" class="e-report-builder__item">
                <div class="e-report-builder__item-header">
                  <EIcon
                    v-if="!isConditionZone(zone.key)"
                    icon="drag_indicator"
                    size="small"
                    class="e-report-builder__grip"
                    aria-hidden="true"
                  />
                  <span class="e-report-builder__name">{{ item.label }}</span>
                  <template v-if="!isConditionZone(zone.key) && zone.items.length > 1">
                    <EButton
                      icon="arrow_upward"
                      size="small"
                      type="secondary"
                      ghost
                      :label="`Move ${item.label} up`"
                      :disabled="isDisabled || item.index === 0"
                      @click="move(zone.key, item.index, -1)"
                    />
                    <EButton
                      icon="arrow_downward"
                      size="small"
                      type="secondary"
                      ghost
                      :label="`Move ${item.label} down`"
                      :disabled="isDisabled || item.index === zone.items.length - 1"
                      @click="move(zone.key, item.index, 1)"
                    />
                  </template>
                  <EButton
                    icon="close"
                    size="small"
                    type="secondary"
                    ghost
                    :label="`Remove ${item.label} from ${zone.title}`"
                    :disabled="isDisabled"
                    @click="remove(zone.key, item.index)"
                  />
                </div>

                <div v-if="zone.key === 'groupBy' && isDateGroup(item.data)" class="e-report-builder__controls">
                  <ESelect
                    :id="`report-granularity-${item.index}`"
                    :model-value="item.data.granularity"
                    label="Grouping"
                    :options="REPORT_GRANULARITIES"
                    :show-clear="false"
                    :disabled="isDisabled"
                    @update:model-value="update('groupBy', item.index, { granularity: $event })"
                  />
                </div>

                <div v-else-if="zone.key === 'values' && item.data.field" class="e-report-builder__controls">
                  <ESelect
                    :id="`report-aggregation-${item.index}`"
                    :model-value="item.data.aggregation"
                    label="Function"
                    :options="aggregationOptions(item.data)"
                    :show-clear="false"
                    :disabled="isDisabled"
                    @update:model-value="update('values', item.index, { aggregation: $event })"
                  />
                </div>

                <div v-else-if="zone.key === 'sort'" class="e-report-builder__controls">
                  <ESelect
                    :id="`report-direction-${item.index}`"
                    :model-value="item.data.direction"
                    label="Direction"
                    :options="REPORT_DIRECTIONS"
                    :show-clear="false"
                    :disabled="isDisabled"
                    @update:model-value="update('sort', item.index, { direction: $event })"
                  />
                </div>

                <EReportCondition
                  v-else-if="isConditionZone(zone.key) && conditionField(zone.key, item.data)"
                  :model-value="item.data"
                  :field="conditionField(zone.key, item.data)"
                  :operators="conditionOperators(zone.key, conditionField(zone.key, item.data).type)"
                  :disabled="isDisabled"
                  @update:model-value="update(zone.key, item.index, $event)"
                />

                <p
                  v-if="isConditionZone(zone.key) && errors[`${zone.key}.${item.index}`]"
                  class="e-report-builder__error"
                >
                  {{ errors[`${zone.key}.${item.index}`] }}
                </p>
              </li>
              <li v-if="!zone.items.length" class="e-report-builder__empty">{{ EMPTY_TEXTS[zone.key] }}</li>
            </VueDraggable>

            <p v-if="zone.error" class="e-report-builder__error" role="alert">{{ zone.error }}</p>
          </section>

          <div class="e-report-builder__options">
            <ESelect
              id="report-output"
              :model-value="definition.output"
              label="Show as"
              :options="outputOptions"
              :show-clear="false"
              :error="errors.output"
              :disabled="isDisabled"
              @update:model-value="patch({ output: $event })"
            />
            <ESelect
              id="report-period"
              :model-value="definition.defaultPeriod"
              label="Default period"
              :options="REPORT_PERIODS"
              :show-clear="false"
              :error="errors.defaultPeriod"
              :disabled="isDisabled"
              @update:model-value="patch({ defaultPeriod: $event })"
            />
          </div>
        </template>
      </ECard>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.e-report-builder {
  font-family: var(--e-font-family-base);
  container-type: inline-size;
  min-width: 0;
}

.e-report-builder__layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--e-space-4);
  align-items: start;
}

// Lado a lado só quando o próprio componente tem largura pra isso (não a janela).
@container (min-width: 720px) {
  .e-report-builder__layout {
    grid-template-columns: 17rem minmax(0, 1fr);
  }
}

.e-report-builder__heading {
  margin: 0;
  font-size: var(--e-font-size-sm);
  font-weight: var(--e-font-weight-semibold);
  color: var(--e-color-text);
}

.e-report-builder__hint {
  margin: var(--e-space-1) 0 0;
  font-size: var(--e-font-size-xs);
  color: var(--e-color-text-secondary);
}

.e-report-builder__fields,
.e-report-builder__drop {
  display: flex;
  flex-direction: column;
  gap: var(--e-space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}

.e-report-builder__field,
.e-report-builder__item {
  border: 1px solid var(--e-color-border);
  border-radius: var(--e-radius-md);
  background: var(--e-color-surface);
  color: var(--e-color-text);
  font-size: var(--e-font-size-sm);
}

.e-report-builder__field {
  display: flex;
  align-items: center;
  gap: var(--e-space-2);
  padding: var(--e-space-1) var(--e-space-2);
  cursor: grab;
}

.e-report-builder__item {
  display: flex;
  flex-direction: column;
  gap: var(--e-space-2);
  padding: var(--e-space-2) var(--e-space-3);
}

.e-report-builder__item-header {
  display: flex;
  align-items: center;
  gap: var(--e-space-1);
}

.e-report-builder__name {
  flex: 1 1 auto;
  min-width: 0;
  overflow-wrap: anywhere;
}

.e-report-builder__type {
  flex: 0 0 auto;
  font-size: var(--e-font-size-xs);
  color: var(--e-color-text-secondary);
}

.e-report-builder__grip {
  flex: 0 0 auto;
  color: var(--e-color-text-secondary);
  cursor: grab;
}

.e-report-builder__zone {
  display: flex;
  flex-direction: column;
  gap: var(--e-space-2);
}

.e-report-builder__zone-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: var(--e-space-8);
}

.e-report-builder__drop {
  min-height: 3rem;
  padding: var(--e-space-2);
  border: 1px dashed var(--e-color-border-strong);
  border-radius: var(--e-radius-md);
  background: var(--e-color-bg);

  &--error {
    border-color: var(--e-color-danger);
  }
}

// O campo arrastado da lista, enquanto passa por cima de uma zona.
.e-report-builder__drop > .e-report-builder__field {
  opacity: 0.5;
}

.e-report-builder__empty {
  padding: var(--e-space-1) var(--e-space-2);
  font-size: var(--e-font-size-sm);
  color: var(--e-color-text-secondary);
}

.e-report-builder__controls,
.e-report-builder__options {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 12rem), 1fr));
  gap: var(--e-space-3);
  align-items: start;
}

.e-report-builder__error {
  margin: 0;
  font-size: var(--e-font-size-xs);
  color: var(--e-color-danger);
}
</style>
