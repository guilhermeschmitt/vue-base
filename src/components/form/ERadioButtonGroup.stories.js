import ERadioButtonGroup from './ERadioButtonGroup.vue';

const plans = [
  { label: 'Mensal', value: 'monthly' },
  { label: 'Anual', value: 'yearly' },
];

/** @type { import('@storybook/vue3-vite').Meta<typeof ERadioButtonGroup> } */
export default {
  title: 'Components/Form/ERadioButtonGroup',
  component: ERadioButtonGroup,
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
    id: 'plano',
    label: 'Plano',
    required: false,
    error: '',
    help: '',
    disabled: false,
    horizontal: true,
    options: plans,
    modelValue: 'monthly',
  },
  render: (args) => ({
    components: { ERadioButtonGroup },
    setup: () => ({ args }),
    template: `<ERadioButtonGroup v-bind="args" :model-value="args.modelValue" @update:modelValue="args.modelValue = $event" />`,
  }),
};

export const Playground = {};

export const Vertical = {
  args: { horizontal: false },
};

export const SemNenhumaSelecionada = {
  args: { modelValue: null },
};

export const Required = {
  args: { required: true, modelValue: null },
};

export const WithError = {
  args: { modelValue: null, error: 'Selecione um plano.' },
};

export const Disabled = {
  args: { disabled: true },
};

/** Sem `label` próprio: o grupo é nomeado por um elemento de fora (`labelledby`), ex. a pergunta ao lado. */
export const NomeadoPorFora = {
  args: {
    id: 'epi',
    label: '',
    labelledby: 'pergunta-epi',
    modelValue: null,
    options: [
      { label: 'Sim', value: true },
      { label: 'Não', value: false },
    ],
  },
  render: (args) => ({
    components: { ERadioButtonGroup },
    setup: () => ({ args }),
    template: `
      <div style="display: flex; align-items: center; justify-content: space-between; gap: 24px; max-width: 480px;">
        <p id="pergunta-epi" style="margin: 0;">O EPI foi utilizado?</p>
        <ERadioButtonGroup v-bind="args" :model-value="args.modelValue" @update:modelValue="args.modelValue = $event" />
      </div>
    `,
  }),
};

/** `segmented` + `block`: ocupa a largura toda, opções do mesmo tamanho; sem título, nomeado por `aria-label`. */
export const SegmentedBlock = {
  args: {
    label: '',
    ariaLabel: 'Type',
    segmented: true,
    block: true,
    modelValue: 'absence',
    options: [
      { label: 'Absence', value: 'absence' },
      { label: 'Vacation', value: 'vacation' },
      { label: 'Meeting', value: 'meeting' },
      { label: 'Holiday', value: 'holiday' },
    ],
  },
  render: (args) => ({
    components: { ERadioButtonGroup },
    setup: () => ({ args }),
    template: `
      <div style="max-width: 480px;">
        <ERadioButtonGroup v-bind="args" :model-value="args.modelValue" @update:modelValue="args.modelValue = $event" />
      </div>
    `,
  }),
};
