import EStatStrip from './EStatStrip.vue';
import ECard from './ECard.vue';

const ITEMS = [
  { key: 'issued', label: 'Issued', value: '171', delta: 7.5, deltaGood: 'none', hint: '24.4 per day' },
  { key: 'called', label: 'Called', value: '131', delta: -10.3, deltaGood: 'none' },
  { key: 'served', label: 'Served', value: '120', delta: -11.8, deltaGood: 'none' },
  {
    key: 'removed',
    label: 'Removed from waiting',
    value: '9',
    delta: 28.6,
    deltaGood: 'none',
    hint: 'Cancelled before being called',
  },
  {
    key: 'service',
    label: 'Median service',
    value: '10m 45s',
    delta: 0.5,
    deltaGood: 'none',
    hint: '9 in 10 finished within 15m 44s',
  },
  { key: 'noShow', label: 'No-show', value: '8.4%', delta: 1.5, deltaSuffix: ' pp', deltaGood: 'down' },
  { key: 'recalled', label: 'Called again', value: '23%', delta: 3, deltaSuffix: ' pp', deltaGood: 'down' },
];

/** @type { import('@storybook/vue3-vite').Meta<typeof EStatStrip> } */
export default {
  title: 'Components/Panel/EStatStrip',
  component: EStatStrip,
  tags: ['autodocs'],
  argTypes: {
    columns: { control: { type: 'number', min: 1, max: 6 } },
    size: { control: 'select', options: ['medium', 'large'] },
    deltaLabel: { control: 'text' },
  },
  args: {
    items: ITEMS,
    columns: 4,
    size: 'medium',
    deltaLabel: 'vs. previous 7 days',
  },
  render: (args) => ({
    components: { EStatStrip, ECard },
    setup: () => ({ args }),
    template: `<ECard><EStatStrip v-bind="args" /></ECard>`,
  }),
};

export const Playground = {};

/** `size="large"` com `progress`: o indicador principal (ex.: espera e % dentro da meta), numa coluna. */
export const Destaque = {
  args: {
    columns: 1,
    size: 'large',
    items: [
      {
        key: 'wait',
        label: 'Median wait',
        value: '8m 58s',
        delta: 34,
        deltaGood: 'down',
        hint: '9 in 10 called within 25m 39s',
      },
      {
        key: 'target',
        label: 'Within wait target',
        value: '67%',
        delta: -7.5,
        deltaSuffix: ' pp',
        progress: 67,
        progressType: 'success',
      },
    ],
  },
  render: (args) => ({
    components: { EStatStrip, ECard },
    setup: () => ({ args }),
    template: `<div style="max-width: 320px;"><ECard><EStatStrip v-bind="args" /></ECard></div>`,
  }),
};

/** A faixa mede a própria largura: estreita, cai pra 2 colunas (e 1 bem estreita). */
export const Estreita = {
  render: (args) => ({
    components: { EStatStrip, ECard },
    setup: () => ({ args }),
    template: `<div style="max-width: 420px;"><ECard><EStatStrip v-bind="args" /></ECard></div>`,
  }),
};
