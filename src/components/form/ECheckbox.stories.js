import ECheckbox from './ECheckbox.vue';

/** @type { import('@storybook/vue3-vite').Meta<typeof ECheckbox> } */
export default {
  title: 'Components/Form/ECheckbox',
  component: ECheckbox,
  tags: ['autodocs'],
  argTypes: {
    id: { control: 'text' },
    label: { control: 'text' },
    required: { control: 'boolean' },
    error: { control: 'text' },
    help: { control: 'text' },
    disabled: { control: 'boolean' },
    binary: { control: 'boolean' },
    checkValue: { control: 'text' },
    uncheckValue: { control: 'text' },
    modelValue: { control: false },
  },
  args: {
    id: 'aceite',
    label: 'I accept the Terms of Service',
    required: false,
    error: '',
    help: '',
    disabled: false,
    binary: true,
    modelValue: false,
  },
  render: (args) => ({
    components: { ECheckbox },
    setup: () => ({ args }),
    template: `<ECheckbox v-bind="args" :model-value="args.modelValue" @update:modelValue="args.modelValue = $event" />`,
  }),
};

export const Playground = {};

export const Checked = {
  args: { modelValue: true },
};

/** `binary: false` — o `v-model` alterna entre `check-value`/`uncheck-value` em vez de `true`/`false`. */
export const ValoresCustomizados = {
  args: {
    label: 'Ativo',
    binary: false,
    checkValue: 'ATIVO',
    uncheckValue: 'INATIVO',
    modelValue: 'INATIVO',
  },
};

export const Required = {
  args: { required: true },
};

export const WithHelp = {
  args: { help: 'Leia os termos com atenção antes de aceitar.' },
};

export const WithError = {
  args: { error: 'Você precisa aceitar os termos para continuar.' },
};

export const Disabled = {
  args: { disabled: true, modelValue: true },
};
