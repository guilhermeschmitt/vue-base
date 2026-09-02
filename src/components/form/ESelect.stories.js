import ESelect from './ESelect.vue';

const cities = [
  { label: 'New York', value: 'ny' },
  { label: 'Rome', value: 'rome' },
  { label: 'London', value: 'london' },
  { label: 'Istanbul', value: 'istanbul' },
  { label: 'Paris', value: 'paris' },
];

const countries = [
  { label: 'Australia', value: 'au', flag: '🇦🇺' },
  { label: 'Brazil', value: 'br', flag: '🇧🇷' },
  { label: 'Canada', value: 'ca', flag: '🇨🇦' },
  { label: 'Germany', value: 'de', flag: '🇩🇪' },
];

/** @type { import('@storybook/vue3-vite').Meta<typeof ESelect> } */
export default {
  title: 'Components/Form/ESelect',
  component: ESelect,
  tags: ['autodocs'],
  argTypes: {
    id: { control: 'text' },
    label: { control: 'text' },
    placeholder: { control: 'text' },
    required: { control: 'boolean' },
    error: { control: 'text' },
    help: { control: 'text' },
    disabled: { control: 'boolean' },
    multiple: { control: 'boolean' },
    selectAll: { control: 'boolean' },
    selectAllLabel: { control: 'text' },
    showClear: { control: 'boolean' },
    filter: { control: 'boolean' },
    loading: { control: 'boolean' },
    loadingLabel: { control: 'text' },
    options: { control: false },
    modelValue: { control: false },
  },
  args: {
    id: 'categoria',
    label: 'Categoria',
    placeholder: 'Selecione',
    required: false,
    error: '',
    help: '',
    disabled: false,
    multiple: false,
    selectAll: false,
    selectAllLabel: 'Selecionar todos',
    showClear: true,
    filter: false,
    loading: false,
    loadingLabel: 'Carregando...',
    options: cities,
  },
  render: (args) => ({
    components: { ESelect },
    setup: () => ({ args }),
    template: `<ESelect v-bind="args" :model-value="args.modelValue" style="max-width: 320px;" @update:modelValue="args.modelValue = $event" />`,
  }),
};

export const Playground = {
  args: { modelValue: null },
};

/** Igual ao print "Clothing" — valor único selecionado, com "×" pra limpar. */
export const ComValorSelecionado = {
  args: { label: 'Item', modelValue: 'rome', placeholder: 'Select a Country' },
};

export const ComFiltro = {
  args: { filter: true, modelValue: null, placeholder: 'Select a Country' },
};

export const Loading = {
  args: { loading: true, modelValue: null },
};

/** `v-model` vira um array; o campo mostra "primeiro (+N mais)" quando há mais de um selecionado. */
export const Multiplo = {
  args: { label: 'Cidades', multiple: true, modelValue: ['ny'] },
};

export const MultiploComMaisDeUm = {
  name: 'Múltiplo (+N mais)',
  args: { label: 'Toppings', multiple: true, modelValue: ['ny', 'rome'] },
};

/** "Selecionar todos" só afeta as opções visíveis no momento (considerando o filtro, se houver). */
export const MultiploComSelecionarTodos = {
  args: { label: 'Cidades', multiple: true, selectAll: true, filter: true, modelValue: [] },
};

/** Slot `#option` customizado — bandeira + nome do país. */
export const OpcaoCustomizada = {
  render: (args) => ({
    components: { ESelect },
    setup: () => ({ args, countries }),
    template: `
      <ESelect v-bind="args" :options="countries" :model-value="args.modelValue" style="max-width: 320px;" @update:modelValue="args.modelValue = $event">
        <template #option="{ option }">
          <span>{{ option.flag }} {{ option.label }}</span>
        </template>
      </ESelect>
    `,
  }),
  args: { label: 'País', placeholder: 'Select a Country', filter: true, modelValue: null },
};

export const SemBotaoLimpar = {
  args: { showClear: false, modelValue: 'rome' },
};

export const WithError = {
  args: { modelValue: null, error: 'Selecione uma categoria.' },
};

export const Disabled = {
  args: { modelValue: 'rome', disabled: true },
};
