import ETextArea from './ETextArea.vue';

/** @type { import('@storybook/vue3-vite').Meta<typeof ETextArea> } */
export default {
  title: 'Components/Form/ETextArea',
  component: ETextArea,
  tags: ['autodocs'],
  argTypes: {
    id: { control: 'text' },
    label: { control: 'text' },
    required: { control: 'boolean' },
    error: { control: 'text' },
    help: { control: 'text' },
    disabled: { control: 'boolean' },
    autoResize: { control: 'boolean' },
    modelValue: { control: 'text' },
  },
  args: {
    id: 'observacoes',
    label: 'Observações',
    required: false,
    error: '',
    help: '',
    disabled: false,
    autoResize: false,
    modelValue: '',
  },
  render: (args) => ({
    components: { ETextArea },
    setup: () => ({ args }),
    template: `<ETextArea v-bind="args" rows="3" style="max-width: 400px;" @update:modelValue="args.modelValue = $event" />`,
  }),
};

export const Playground = {};

/** Digite várias linhas (ou cole um texto longo) para ver a caixa crescer em vez de rolar por dentro. */
export const AutoResize = {
  args: {
    autoResize: true,
    modelValue: 'Esse campo cresce conforme o texto ultrapassa a altura inicial...\nContinue digitando pra ver.',
  },
};

export const Required = {
  args: { required: true },
};

export const WithHelp = {
  args: { help: 'Máximo de 500 caracteres.' },
};

export const WithError = {
  args: { error: 'Esse campo é obrigatório.' },
};

export const Disabled = {
  args: { disabled: true, modelValue: 'Texto desabilitado.' },
};
