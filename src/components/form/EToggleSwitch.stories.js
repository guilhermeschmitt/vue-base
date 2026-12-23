import EToggleSwitch from './EToggleSwitch.vue';

/** @type { import('@storybook/vue3-vite').Meta<typeof EToggleSwitch> } */
export default {
  title: 'Components/Form/EToggleSwitch',
  component: EToggleSwitch,
  tags: ['autodocs'],
  argTypes: {
    id: { control: 'text' },
    label: { control: 'text' },
    binary: { control: 'boolean' },
    checkValue: { control: 'text' },
    uncheckValue: { control: 'text' },
    indeterminate: { control: 'boolean' },
    disabled: { control: 'boolean' },
    checkLabel: { control: 'text' },
    uncheckLabel: { control: 'text' },
    modelValue: { control: false },
  },
  args: {
    id: 'modo-aviao',
    label: 'Airplane Mode',
    binary: true,
    indeterminate: false,
    disabled: false,
    checkLabel: '',
    uncheckLabel: '',
    modelValue: false,
  },
  render: (args) => ({
    components: { EToggleSwitch },
    setup: () => ({ args }),
    template: `<EToggleSwitch v-bind="args" :model-value="args.modelValue" @update:modelValue="args.modelValue = $event" />`,
  }),
};

/** Igual ao primeiro print — label único à direita. */
export const Playground = {};

export const Checked = {
  args: { modelValue: true },
};

/** Parcial: parte do grupo ligada. O clique liga tudo. */
export const Indeterminate = {
  args: { indeterminate: true },
};

/** Igual ao segundo print — label dos dois lados, o `label` simples é ignorado. */
export const LabelDosDoisLados = {
  args: { label: '', uncheckLabel: 'Off', checkLabel: 'On', modelValue: false },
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

export const Disabled = {
  args: { disabled: true, modelValue: true },
};

export const DisabledDesligado = {
  name: 'Disabled (desligado)',
  args: { disabled: true, modelValue: false },
};
