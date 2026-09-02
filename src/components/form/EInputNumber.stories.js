import EInputNumber from './EInputNumber.vue';

/** @type { import('@storybook/vue3-vite').Meta<typeof EInputNumber> } */
export default {
  title: 'Components/Form/EInputNumber',
  component: EInputNumber,
  tags: ['autodocs'],
  argTypes: {
    id: { control: 'text' },
    label: { control: 'text' },
    required: { control: 'boolean' },
    error: { control: 'text' },
    help: { control: 'text' },
    disabled: { control: 'boolean' },
    useGrouping: { control: 'boolean' },
    minFractionDigits: { control: 'number' },
    maxFractionDigits: { control: 'number' },
    min: { control: 'number' },
    max: { control: 'number' },
    mode: { control: 'select', options: ['decimal', 'currency'] },
    currency: { control: 'select', options: ['BRL', 'USD', 'EUR'] },
    prefix: { control: 'text' },
    suffix: { control: 'text' },
    showButtons: { control: 'boolean' },
    format: { control: 'boolean' },
    modelValue: { control: 'number' },
  },
  args: {
    id: 'quantidade',
    label: 'Quantidade',
    required: false,
    error: '',
    help: '',
    disabled: false,
    useGrouping: true,
    minFractionDigits: 0,
    maxFractionDigits: 0,
    mode: 'decimal',
    currency: 'BRL',
    prefix: '',
    suffix: '',
    showButtons: false,
    format: true,
    modelValue: 1234567,
  },
  render: (args) => ({
    components: { EInputNumber },
    setup: () => ({ args }),
    template: `<EInputNumber v-bind="args" style="max-width: 320px;" @update:modelValue="args.modelValue = $event" />`,
  }),
};

/** Digite no campo para conferir a formatação ao vivo (separador de milhar aparecendo em tempo real, sem o cursor pular de lugar). */
export const Playground = {};

export const SemAgrupamento = {
  args: { useGrouping: false },
};

export const ComCasasDecimais = {
  args: { modelValue: 1234.5, minFractionDigits: 2, maxFractionDigits: 2 },
};

export const Moeda = {
  args: {
    label: 'Valor',
    mode: 'currency',
    currency: 'BRL',
    minFractionDigits: 2,
    maxFractionDigits: 2,
    modelValue: 1999.9,
  },
};

export const ComBotoes = {
  args: { showButtons: true, min: 0, max: 100 },
};

export const PrefixoESufixo = {
  args: { prefix: '', suffix: ' kg', modelValue: 75 },
};

export const SalvaComoTextoExibido = {
  name: 'format=false (salva a string exibida)',
  args: { format: false, modelValue: '1.234' },
};

export const WithError = {
  args: { error: 'Informe um valor válido.' },
};

export const Disabled = {
  args: { disabled: true },
};
