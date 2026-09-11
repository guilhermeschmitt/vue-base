<script setup>
import { computed } from 'vue';
import ESelect from './ESelect.vue';

defineOptions({ inheritAttrs: false });

/**
 * EBooleanSelect — `ESelect` com as opções já fixas em `true`/`false`, pro
 * caso (muito comum em filtro de listagem) de um campo booleano que precisa
 * de combobox em vez de um `ECheckbox`/`EToggleSwitch` (ex.: pra caber junto
 * dos outros filtros de uma `EFilter`, ou pra ter um estado "nenhum dos
 * dois" — `v-model` `null`/`undefined` — que um checkbox não representa).
 *
 * `v-model` recebe `true`, `false` ou `null` (nenhuma opção selecionada) —
 * nunca o objeto de opção nem outro valor. Os textos de cada opção são
 * `trueLabel`/`falseLabel` (padrão "Active"/"Inactive").
 *
 * @example
 * <EBooleanSelect id="filter-active" v-model="filters.active" label="Situation" />
 *
 * @example Com textos customizados
 * <EBooleanSelect v-model="form.hasChildren" label="Has children" true-label="Yes" false-label="No" />
 */
const props = defineProps({
  /** Id do campo — associa o label ao input e conecta a mensagem de erro/ajuda via aria-describedby. */
  id: {
    type: String,
    default: undefined,
  },

  /** Texto do label, exibido dentro da caixa, acima do input. */
  label: {
    type: String,
    default: '',
  },

  /** Marca o campo como obrigatório: exibe um "*" vermelho ao lado do label. */
  required: {
    type: Boolean,
    default: false,
  },

  /** Mensagem de erro — deixa o label e a borda vermelhos e substitui o `help` embaixo do input. */
  error: {
    type: String,
    default: '',
  },

  /** Mensagem de ajuda exibida embaixo do input quando não há `error`. */
  help: {
    type: String,
    default: '',
  },

  /** Desabilita o campo. */
  disabled: {
    type: Boolean,
    default: false,
  },

  /** Texto exibido quando nada está selecionado. */
  placeholder: {
    type: String,
    default: '',
  },

  /** Exibe um "×" para limpar a seleção (volta pra `null`) quando há algum valor selecionado. */
  showClear: {
    type: Boolean,
    default: true,
  },

  /** Texto da opção `true`. */
  trueLabel: {
    type: String,
    default: 'Active',
  },

  /** Texto da opção `false`. */
  falseLabel: {
    type: String,
    default: 'Inactive',
  },
});

const model = defineModel();

const options = computed(() => [
  { label: props.trueLabel, value: true },
  { label: props.falseLabel, value: false },
]);
</script>

<template>
  <ESelect
    :id="id"
    v-model="model"
    :label="label"
    :required="required"
    :error="error"
    :help="help"
    :disabled="disabled"
    :placeholder="placeholder"
    :show-clear="showClear"
    :options="options"
    v-bind="$attrs"
  />
</template>
