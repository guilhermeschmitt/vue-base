import EChart from './EChart.vue';

/** @type { import('@storybook/vue3-vite').Meta<typeof EChart> } */
export default {
  title: 'Components/Data/EChart',
  component: EChart,
  tags: ['autodocs'],
  argTypes: {
    type: { control: 'select', options: ['bar', 'line', 'pie'] },
    stacked: { control: 'boolean' },
    hideLegend: { control: 'boolean' },
    height: { control: 'text' },
  },
  args: {
    type: 'bar',
    title: 'Tickets per day',
    labels: ['25 Sep', '26 Sep', '27 Sep', '28 Sep', '29 Sep', '30 Sep', '1 Oct'],
    datasets: [
      { label: 'Served', data: [22, 25, 11, 0, 24, 21, 19], tone: 'primary' },
      { label: 'Cancelled after call', data: [1, 2, 0, 0, 3, 1, 1], tone: 'warning' },
      { label: 'Removed from waiting', data: [2, 1, 1, 0, 0, 2, 2], tone: 'neutral' },
    ],
    stacked: true,
    height: '260px',
  },
  render: (args) => ({
    components: { EChart },
    setup: () => ({ args }),
    template: `<div style="max-width: 640px;"><EChart v-bind="args" /></div>`,
  }),
};

export const Playground = {};

/** Linhas com `null` interrompem (dia sem dado), e `formatValue` formata eixo, tooltip e a tabela escondida. */
export const Linhas = {
  args: {
    type: 'line',
    title: 'Median wait and service per day',
    stacked: false,
    datasets: [
      { label: 'Wait', data: [480, 520, 610, null, 450, 500, 530], tone: 'info' },
      { label: 'Service', data: [600, 640, 590, null, 620, 610, 650], tone: 'primary' },
    ],
    formatValue: (value) => (value === null || value === undefined ? '—' : `${Math.round(value / 60)}m`),
  },
};

/** `details` acrescenta um texto por ponto no tooltip (passe o mouse ou toque) e na tabela escondida. */
export const ComDetalhePorPonto = {
  args: {
    type: 'line',
    title: 'Bench press: heaviest completed set per session',
    stacked: false,
    labels: ['1 Oct', '15 Oct', '29 Oct', '12 Nov'],
    datasets: [{ label: 'Weight', data: [40, 45, 45, 50], details: ['10 reps', '8 reps', '9 reps', '6 reps'] }],
    formatValue: (value) => `${value} kg`,
  },
};

/** Cada fatia tem um número, repetido na legenda com o valor e a porcentagem; a cor não é a única pista. */
export const Pizza = {
  args: {
    type: 'pie',
    title: 'Services by department',
    stacked: false,
    height: '280px',
    labels: ['Support', 'Sales', 'Billing', 'Legal', 'IT', 'Others'],
    datasets: [
      {
        label: 'Count',
        data: [40, 35, 30, 4, 2, 1],
        tones: ['primary', 'warning', 'info', 'success', 'danger', 'neutral'],
      },
    ],
  },
};
