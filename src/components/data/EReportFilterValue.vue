<script setup>
import { computed, ref, useId, watch } from 'vue';
import EInputText from '../form/EInputText.vue';
import EInputNumber from '../form/EInputNumber.vue';
import EInputDate from '../form/EInputDate.vue';
import ESelect from '../form/ESelect.vue';
import { toIsoDate } from '../../utils/dateTimeFormatter';
import { isDateType, isListOperator, isUnaryOperator } from '../../utils/report';

/**
 * EReportFilterValue — o campo de valor de um filtro de relatório, conforme o tipo do campo e a condição. O `v-model`
 * é sempre a lista de textos do contrato (`values`): data em `YYYY-MM-DD`, número com ponto, booleano `"true"`/
 * `"false"`, enum com o valor cru. Sem valor (`IS_NULL`/`NOT_NULL`) não mostra nada; `BETWEEN` mostra dois campos.
 * O `EReportCondition` já o usa; a tela usa avulso pra pedir os filtros `askOnRun` antes de executar.
 *
 * @example
 * <EReportFilterValue v-model="filter.values" :field="catalogField" :operator="filter.operator" />
 */
const props = defineProps({
  /** Campo do catálogo (`{ key, label, type, options }`). */
  field: {
    type: Object,
    required: true,
  },

  /** Condição do filtro (`EQ`, `BETWEEN`, `IN`...). */
  operator: {
    type: String,
    required: true,
  },

  /** Rótulo do campo de valor. */
  label: {
    type: String,
    default: 'Value',
  },

  /** Mensagem de erro. */
  error: {
    type: String,
    default: '',
  },

  /** Desabilita os campos. */
  disabled: {
    type: Boolean,
    default: false,
  },
});

const model = defineModel({ type: Array, default: () => [] });

const id = useId();
const isList = computed(() => isListOperator(props.operator));
const positions = computed(() => (props.operator === 'BETWEEN' ? [0, 1] : [0]));
const labelOf = (position) =>
  props.operator === 'BETWEEN' ? `${props.label} (${position ? 'to' : 'from'})` : props.label;

const options = computed(() =>
  props.field.type === 'BOOLEAN'
    ? [
        { label: 'Yes', value: 'true' },
        { label: 'No', value: 'false' },
      ]
    : (props.field.options ?? []),
);

const selected = computed({
  get: () => (isList.value ? model.value : (model.value[0] ?? null)),
  set: (value) => {
    if (isList.value) model.value = value ?? [];
    else model.value = value === null || value === undefined ? [] : [value];
  },
});

function setAt(position, value) {
  const next = positions.value.map((index) => (index === position ? value : (model.value[index] ?? '')));
  model.value = next.every((item) => item === '') ? [] : next;
}

const toText = (value) => (value === null || value === undefined ? '' : String(value));
const toNumber = (value) => (value === undefined || value === '' ? null : Number(value));
const toDate = (value) => value || null;

// Lista digitada (texto/número): o texto é guardado à parte, senão a vírgula recém-digitada sumiria.
const parseList = (text) =>
  text
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
const listText = ref(model.value.join(', '));
watch(
  () => model.value,
  (values) => {
    if (parseList(listText.value).join('\n') !== values.join('\n')) listText.value = values.join(', ');
  },
);

function setList(text) {
  listText.value = text;
  model.value = parseList(text);
}
</script>

<template>
  <template v-if="!isUnaryOperator(operator)">
    <ESelect
      v-if="field.type === 'ENUM' || field.type === 'BOOLEAN'"
      :id="id"
      v-model="selected"
      :label="label"
      :options="options"
      :multiple="isList"
      :error="error"
      :disabled="disabled"
    />

    <EInputText
      v-else-if="isList"
      :id="id"
      :model-value="listText"
      :label="label"
      help="Separate the values with commas."
      :error="error"
      :disabled="disabled"
      @update:model-value="setList"
    />

    <template v-else>
      <template v-for="position in positions" :key="position">
        <EInputDate
          v-if="isDateType(field.type)"
          :id="`${id}-${position}`"
          :model-value="toDate(model[position])"
          :label="labelOf(position)"
          :error="error"
          :disabled="disabled"
          @update:model-value="setAt(position, toIsoDate($event))"
        />
        <EInputNumber
          v-else-if="field.type === 'NUMBER'"
          :id="`${id}-${position}`"
          :model-value="toNumber(model[position])"
          :label="labelOf(position)"
          :use-grouping="false"
          :max-fraction-digits="2"
          :error="error"
          :disabled="disabled"
          @update:model-value="setAt(position, toText($event))"
        />
        <EInputText
          v-else
          :id="`${id}-${position}`"
          :model-value="model[position] ?? ''"
          :label="labelOf(position)"
          :error="error"
          :disabled="disabled"
          @update:model-value="setAt(position, $event)"
        />
      </template>
    </template>
  </template>
</template>
