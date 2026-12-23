import EHeatmap from './EHeatmap.vue';

const HOURS = Array.from({ length: 10 }, (_, index) => index + 8);

/** @type { import('@storybook/vue3-vite').Meta<typeof EHeatmap> } */
export default {
  title: 'Components/Data/EHeatmap',
  component: EHeatmap,
  tags: ['autodocs'],
  args: {
    title: 'Tickets issued per day of the week and hour',
    rows: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((label, index) => ({ key: index + 1, label })),
    columns: HOURS.map((hour) => ({ key: hour, label: `${hour}:00` })),
    values: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((_, row) =>
      HOURS.map((hour) =>
        row === 5 && hour > 12 ? 0 : Math.round(((hour === 10 || hour === 14 ? 6 : 2) + (row % 3)) * 10) / 10,
      ),
    ),
    columnLabelEvery: 2,
  },
  render: (args) => ({
    components: { EHeatmap },
    setup: () => ({ args }),
    template: `<div style="max-width: 720px;"><EHeatmap v-bind="args" /></div>`,
  }),
};

export const Playground = {};
