import EInputDate from './EInputDate.vue';

/**
 * `modelValue` não é exposto como control aqui (é um `Date`/array de `Date`,
 * o control nativo de data do Storybook não serializa bem isso) — cada
 * story define seu próprio valor inicial e você interage direto com o
 * calendário/digitando no campo pra ver o resultado.
 *
 * @type { import('@storybook/vue3-vite').Meta<typeof EInputDate> }
 */
export default {
  title: 'Components/Form/EInputDate',
  component: EInputDate,
  tags: ['autodocs'],
  argTypes: {
    id: { control: 'text' },
    label: { control: 'text' },
    required: { control: 'boolean' },
    error: { control: 'text' },
    help: { control: 'text' },
    disabled: { control: 'boolean' },
    dateFormat: { control: 'text' },
    range: { control: 'boolean' },
    modelValue: { control: false },
    min: { control: false },
    max: { control: false },
  },
  args: {
    id: 'data',
    label: 'Data',
    required: false,
    error: '',
    help: '',
    disabled: false,
    dateFormat: 'dd/mm/yyyy',
    range: false,
  },
  render: (args) => ({
    components: { EInputDate },
    setup: () => ({ args }),
    template: `<EInputDate v-bind="args" :model-value="args.modelValue" style="max-width: 320px;" @update:modelValue="args.modelValue = $event" />`,
  }),
};

/** Clique no campo (ou digite uma data no formato "dd/mm/yyyy") para abrir/preencher. */
export const Playground = {
  args: { modelValue: null },
};

export const ComDataSelecionada = {
  args: { modelValue: new Date() },
};

/** Datas fora do intervalo aparecem desabilitadas no calendário. */
export const ComMinEMax = {
  args: {
    modelValue: null,
    min: new Date(new Date().getFullYear(), new Date().getMonth(), 5),
    max: new Date(new Date().getFullYear(), new Date().getMonth(), 20),
  },
};

/** `v-model` vira um array `[inicio, fim]`; clique em duas datas para formar o intervalo. */
export const Intervalo = {
  args: { range: true, modelValue: [null, null], label: 'Período' },
};

export const IntervaloComValorInicial = {
  args: {
    range: true,
    label: 'Período',
    modelValue: [
      new Date(new Date().getFullYear(), new Date().getMonth(), 5),
      new Date(new Date().getFullYear(), new Date().getMonth(), 15),
    ],
  },
};

export const WithError = {
  args: { modelValue: null, error: 'Selecione uma data válida.' },
};

export const Disabled = {
  args: { modelValue: new Date(), disabled: true },
};
