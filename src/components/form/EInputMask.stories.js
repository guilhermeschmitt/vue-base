import EInputMask from './EInputMask.vue';

/** @type { import('@storybook/vue3-vite').Meta<typeof EInputMask> } */
export default {
  title: 'Components/Form/EInputMask',
  component: EInputMask,
  tags: ['autodocs'],
  argTypes: {
    id: { control: 'text' },
    label: { control: 'text' },
    mask: { control: 'text' },
    placeholder: { control: 'text' },
    required: { control: 'boolean' },
    error: { control: 'text' },
    help: { control: 'text' },
    disabled: { control: 'boolean' },
    unmask: { control: 'boolean' },
    autoClear: { control: 'boolean' },
    modelValue: { control: 'text' },
  },
  args: {
    id: 'telefone',
    label: 'Telefone',
    mask: '(999) 999-9999',
    placeholder: '(999) 999-9999',
    required: false,
    error: '',
    help: '',
    disabled: false,
    unmask: false,
    autoClear: true,
    modelValue: '',
  },
  render: (args) => ({
    components: { EInputMask },
    setup: () => ({ args }),
    template: `<EInputMask v-bind="args" style="max-width: 320px;" @update:modelValue="args.modelValue = $event" />`,
  }),
};

/** Digite pra ver a máscara sendo preenchida em tempo real. Saia do campo sem terminar de preencher pra ver o autoClear. */
export const Playground = {};

export const Data = {
  args: {
    id: 'data',
    label: 'Data',
    mask: '99/99/9999',
    placeholder: '99/99/9999',
  },
};

export const Cpf = {
  name: 'CPF',
  args: {
    id: 'cpf',
    label: 'CPF',
    mask: '999.999.999-99',
    placeholder: '999.999.999-99',
  },
};

/** `unmask` — o `v-model` recebe só os dígitos digitados, sem os literais da máscara. */
export const SemMascaraNoValor = {
  name: 'unmask=true',
  args: {
    id: 'cpf-unmask',
    label: 'CPF (v-model sem máscara)',
    mask: '999.999.999-99',
    placeholder: '999.999.999-99',
    unmask: true,
  },
};

/** `autoClear=false` — o valor parcial fica no campo mesmo incompleto ao perder o foco. */
export const SemAutoClear = {
  name: 'autoClear=false',
  args: { autoClear: false },
};

/** `999?99` — os 2 últimos dígitos são opcionais (a máscara já é considerada completa com só 3). */
export const ComParteOpcional = {
  args: {
    id: 'cep',
    label: 'CEP (últimos 2 dígitos opcionais)',
    mask: '999?99',
    placeholder: '999?99',
  },
};

export const WithError = {
  args: { error: 'Telefone inválido.' },
};

export const Disabled = {
  args: { disabled: true, modelValue: '1198765432' },
};
