<script setup>
import { computed, useId } from 'vue';
import ESelect from '../form/ESelect.vue';
import ECheckbox from '../form/ECheckbox.vue';
import EReportFilterValue from './EReportFilterValue.vue';
import { isListOperator, isUnaryOperator, reportOperators } from '../../utils/report';

/**
 * EReportCondition — uma condição de relatório: o select **Condition**, o valor (`EReportFilterValue`) e a caixa "Ask
 * for the value when running", que esconde o valor. Usada pelo `EReportBuilder` nos filtros e nos filtros de
 * resultado. O `v-model` é o item da definição (`{ operator, values, askOnRun }`; as outras chaves, como `field` ou
 * `key`, são devolvidas como vieram). Trocar a condição ajusta a quantidade de valores.
 *
 * @example
 * <EReportCondition v-model="filter" :field="catalogField" />
 */
const props = defineProps({
  /** Campo do catálogo (`{ key, label, type, options }`) ou a coluna de valor de `reportHavingField`. */
  field: {
    type: Object,
    required: true,
  },

  /** Condições oferecidas (`{ value, label }`). Padrão: todas as do tipo do campo. */
  operators: {
    type: Array,
    default: null,
  },

  /** Desabilita os campos. */
  disabled: {
    type: Boolean,
    default: false,
  },
});

/** O item da definição. Nunca é alterado no lugar: cada mudança emite um objeto novo. */
const model = defineModel({ type: Object, required: true });

const id = useId();
const options = computed(() => props.operators ?? reportOperators(props.field.type));

function patch(changes) {
  model.value = { ...model.value, ...changes };
}

function changeOperator(operator) {
  const values = model.value.values ?? [];
  let next = values;
  if (isUnaryOperator(operator)) next = [];
  else if (operator === 'BETWEEN') next = values.length ? [values[0], values[1] ?? ''] : [];
  else if (!isListOperator(operator)) next = values.slice(0, 1);
  patch({ operator, values: next });
}
</script>

<template>
  <div class="e-report-condition">
    <div class="e-report-condition__controls">
      <ESelect
        :id="`${id}-operator`"
        :model-value="model.operator"
        label="Condition"
        :options="options"
        :show-clear="false"
        :disabled="disabled"
        @update:model-value="changeOperator"
      />
      <EReportFilterValue
        v-if="!model.askOnRun"
        :model-value="model.values"
        :field="field"
        :operator="model.operator"
        :disabled="disabled"
        @update:model-value="patch({ values: $event })"
      />
    </div>
    <ECheckbox
      v-if="!isUnaryOperator(model.operator)"
      :id="`${id}-ask`"
      :model-value="model.askOnRun"
      label="Ask for the value when running"
      :disabled="disabled"
      @update:model-value="patch({ askOnRun: $event })"
    />
  </div>
</template>

<style lang="scss" scoped>
.e-report-condition {
  display: flex;
  flex-direction: column;
  gap: var(--e-space-2);
  min-width: 0;
}

.e-report-condition__controls {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 12rem), 1fr));
  gap: var(--e-space-3);
  align-items: start;
}
</style>
