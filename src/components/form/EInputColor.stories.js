import EInputColor from './EInputColor.vue';

/** @type { import('@storybook/vue3-vite').Meta<typeof EInputColor> } */
export default {
  title: 'Components/Form/EInputColor',
  component: EInputColor,
  tags: ['autodocs'],
  argTypes: {
    id: { control: 'text' },
    label: { control: 'text' },
    required: { control: 'boolean' },
    error: { control: 'text' },
    help: { control: 'text' },
    disabled: { control: 'boolean' },
    modelValue: { control: 'text' },
  },
  args: {
    id: 'color',
    label: 'Color',
    required: false,
    error: '',
    help: '',
    disabled: false,
    modelValue: '#1F6FEB',
  },
  render: (args) => ({
    components: { EInputColor },
    setup: () => ({ args }),
    template: `<EInputColor v-bind="args" style="max-width: 220px;" @update:modelValue="args.modelValue = $event" />`,
  }),
};

export const Playground = {};

/** Sem cor: a amostra fica hachurada até digitar ou escolher uma. */
export const Vazio = {
  args: { modelValue: '', required: true },
};

/** Valor inválido segue cru pro `v-model`; quem mostra o erro é a validação da tela (`yup.string().hexColor()`). */
export const ComErro = {
  args: { modelValue: '#12', error: 'Use the #RRGGBB format.' },
};

export const Disabled = {
  args: { disabled: true },
};
