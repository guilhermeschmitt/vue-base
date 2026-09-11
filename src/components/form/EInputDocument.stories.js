import EInputDocument from './EInputDocument.vue';

/** @type { import('@storybook/vue3-vite').Meta<typeof EInputDocument> } */
export default {
  title: 'Components/Form/EInputDocument',
  component: EInputDocument,
  tags: ['autodocs'],
  argTypes: {
    id: { control: 'text' },
    label: { control: 'text' },
    placeholder: { control: 'text' },
    required: { control: 'boolean' },
    error: { control: 'text' },
    help: { control: 'text' },
    disabled: { control: 'boolean' },
    unmask: { control: 'boolean' },
    modelValue: { control: 'text' },
  },
  args: {
    id: 'cpf-cnpj',
    label: 'CPF/CNPJ',
    placeholder: '',
    required: false,
    error: '',
    help: '',
    disabled: false,
    unmask: false,
    modelValue: '',
  },
  render: (args) => ({
    components: { EInputDocument },
    setup: () => ({ args }),
    template: `<EInputDocument v-bind="args" style="max-width: 320px;" @update:modelValue="args.modelValue = $event" />`,
  }),
};

/**
 * Digite 11 caracteres pra ver a máscara de CPF aparecer sozinha, continue
 * até 14 pra virar CNPJ (letras são aceitas e maiusculizadas nas 12
 * primeiras posições — novo CNPJ alfanumérico da Receita). Saia do campo
 * (blur) com uma quantidade que não seja nem 11 nem 14 pra ver o campo
 * limpar sozinho.
 */
export const Playground = {};

/** `unmask` — o `v-model` recebe só os caracteres digitados, sem a pontuação da máscara. */
export const SemMascaraNoValor = {
  name: 'unmask=true',
  args: {
    id: 'cpf-cnpj-unmask',
    label: 'CPF/CNPJ (v-model sem máscara)',
    unmask: true,
  },
};

/** Já chega com um CPF completo (sem pontuação) — a máscara é aplicada ao montar. */
export const ComCpfPreenchido = {
  args: { modelValue: '11144477735' },
};

/** Já chega com um CNPJ alfanumérico completo. */
export const ComCnpjAlfanumericoPreenchido = {
  args: { modelValue: '12ABC34501DE35' },
};

export const WithError = {
  args: { error: 'CPF/CNPJ inválido.' },
};

export const Disabled = {
  args: { disabled: true, modelValue: '11144477735' },
};
