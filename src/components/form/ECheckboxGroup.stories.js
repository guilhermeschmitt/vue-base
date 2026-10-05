import ECheckboxGroup from './ECheckboxGroup.vue';

const departments = [
  { label: 'Accounting', value: 'acc' },
  { label: 'Marketing', value: 'mkt' },
  { label: 'Production', value: 'prod' },
  { label: 'Research', value: 'rsc' },
];

/** @type { import('@storybook/vue3-vite').Meta<typeof ECheckboxGroup> } */
export default {
  title: 'Components/Form/ECheckboxGroup',
  component: ECheckboxGroup,
  tags: ['autodocs'],
  argTypes: {
    id: { control: 'text' },
    label: { control: 'text' },
    required: { control: 'boolean' },
    error: { control: 'text' },
    help: { control: 'text' },
    disabled: { control: 'boolean' },
    horizontal: { control: 'boolean' },
    options: { control: false },
    modelValue: { control: false },
  },
  args: {
    id: 'departamentos',
    label: 'Departamentos',
    required: false,
    error: '',
    help: '',
    disabled: false,
    horizontal: true,
    options: departments,
    modelValue: ['mkt', 'prod', 'rsc'],
  },
  render: (args) => ({
    components: { ECheckboxGroup },
    setup: () => ({ args }),
    template: `<ECheckboxGroup v-bind="args" :model-value="args.modelValue" @update:modelValue="args.modelValue = $event" />`,
  }),
};

export const Playground = {};

/** Igual ao print anexado (lista vertical, algumas já marcadas). */
export const Vertical = {
  args: { horizontal: false },
};

export const SemNenhumaSelecionada = {
  args: { modelValue: [] },
};

export const Required = {
  args: { required: true, modelValue: [] },
};

export const WithError = {
  args: { modelValue: [], error: 'Selecione ao menos um departamento.' },
};

export const Disabled = {
  args: { disabled: true },
};

/** Chips com tom: filtro de categorias que também é a legenda das cores (ex. tipos de evento do `ECalendar`). */
export const Chips = {
  args: {
    label: '',
    ariaLabel: 'Event types',
    chips: true,
    options: [
      { label: 'Absence', value: 'ABSENCE', tone: 'warning' },
      { label: 'Vacation', value: 'VACATION', tone: 'success' },
      { label: 'Meeting', value: 'MEETING', tone: 'primary' },
      { label: 'Holiday', value: 'HOLIDAY', tone: 'info' },
    ],
    modelValue: ['ABSENCE', 'VACATION', 'MEETING'],
  },
};
