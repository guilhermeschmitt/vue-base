import EBooleanSelect from './EBooleanSelect.vue';

/** @type { import('@storybook/vue3-vite').Meta<typeof EBooleanSelect> } */
export default {
  title: 'Components/Form/EBooleanSelect',
  component: EBooleanSelect,
  tags: ['autodocs'],
  argTypes: {
    id: { control: 'text' },
    label: { control: 'text' },
    placeholder: { control: 'text' },
    required: { control: 'boolean' },
    error: { control: 'text' },
    help: { control: 'text' },
    disabled: { control: 'boolean' },
    showClear: { control: 'boolean' },
    trueLabel: { control: 'text' },
    falseLabel: { control: 'text' },
    modelValue: { control: false },
  },
  args: {
    id: 'filter-active',
    label: 'Situation',
    placeholder: 'Selecione',
    required: false,
    error: '',
    help: '',
    disabled: false,
    showClear: true,
    trueLabel: 'Active',
    falseLabel: 'Inactive',
  },
  render: (args) => ({
    components: { EBooleanSelect },
    setup: () => ({ args }),
    template: `<EBooleanSelect v-bind="args" :model-value="args.modelValue" style="max-width: 320px;" @update:modelValue="args.modelValue = $event" />`,
  }),
};

export const Playground = {
  args: { modelValue: null },
};

export const Ativo = {
  args: { modelValue: true },
};

export const Inativo = {
  args: { modelValue: false },
};

/** Textos das opções customizados — o par `true`/`false` continua fixo, só o rótulo muda. */
export const TextosCustomizados = {
  args: { label: 'Has children', trueLabel: 'Yes', falseLabel: 'No', modelValue: null },
};

export const WithError = {
  args: { modelValue: null, error: 'Selecione a situação.' },
};

export const Disabled = {
  args: { modelValue: true, disabled: true },
};
