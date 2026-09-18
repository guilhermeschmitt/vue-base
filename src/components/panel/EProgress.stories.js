import EProgress from './EProgress.vue';

/** @type { import('@storybook/vue3-vite').Meta<typeof EProgress> } */
export default {
  title: 'Components/Panel/EProgress',
  component: EProgress,
  tags: ['autodocs'],
  argTypes: {
    value: { control: { type: 'range', min: 0, max: 100, step: 1 } },
    max: { control: 'number' },
    label: { control: 'text' },
    showValue: { control: 'boolean' },
    valueLabel: { control: 'text' },
    type: { control: 'select', options: ['primary', 'success', 'warning', 'danger', 'info'] },
    color: { control: 'color' },
    size: { control: 'select', options: ['small', 'medium', 'large'] },
    indeterminate: { control: 'boolean' },
  },
  args: {
    value: 60,
    max: 100,
    label: 'Upload',
    showValue: true,
    valueLabel: '',
    type: 'primary',
    color: '',
    size: 'medium',
    indeterminate: false,
  },
  render: (args) => ({
    components: { EProgress },
    setup: () => ({ args }),
    template: `<div style="max-width: 400px;"><EProgress v-bind="args" /></div>`,
  }),
};

export const Playground = {};

/** `value-label` troca a porcentagem por outro texto — útil quando a contagem é a leitura natural. */
export const ContagemNoLugarDaPorcentagem = {
  args: { value: 3, max: 7, label: 'Exercícios feitos', valueLabel: '3 / 7', type: 'success' },
};

export const SemLabel = {
  args: { label: '', showValue: false },
};

/** Sem `value` (ou com `indeterminate`), um trecho corre em loop e o `aria-valuenow` é omitido. */
export const Indeterminada = {
  args: { value: undefined, label: 'Processando', indeterminate: true },
};

export const Tipos = {
  render: () => ({
    components: { EProgress },
    template: `
      <div style="max-width: 400px; display: flex; flex-direction: column; gap: 16px;">
        <EProgress :value="70" label="Primary" show-value />
        <EProgress :value="70" label="Success" show-value type="success" />
        <EProgress :value="70" label="Warning" show-value type="warning" />
        <EProgress :value="70" label="Danger" show-value type="danger" />
        <EProgress :value="70" label="Info" show-value type="info" />
        <EProgress :value="70" label="Cor customizada" show-value color="#c98c36" />
      </div>
    `,
  }),
};

export const Tamanhos = {
  render: () => ({
    components: { EProgress },
    template: `
      <div style="max-width: 400px; display: flex; flex-direction: column; gap: 16px;">
        <EProgress :value="50" size="small" label="Small" />
        <EProgress :value="50" size="medium" label="Medium" />
        <EProgress :value="50" size="large" label="Large" />
      </div>
    `,
  }),
};
