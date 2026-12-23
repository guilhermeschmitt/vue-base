import ETimeline from './ETimeline.vue';

const TODAY = new Date(2026, 8, 30, 15, 0);

const ITEMS = [
  { key: 1, at: new Date(2026, 8, 28, 9, 12), icon: 'add_task', tone: 'info', text: 'Ana created the task' },
  { key: 2, at: new Date(2026, 8, 29, 10, 3), icon: 'person', tone: 'neutral', text: 'Bruno took the task' },
  { key: 3, at: new Date(2026, 8, 29, 10, 4), icon: 'play_arrow', tone: 'primary', text: 'Bruno started working' },
  { key: 4, at: new Date(2026, 8, 30, 8, 40), icon: 'report', tone: 'danger', text: 'Carla reported an error' },
  {
    key: 5,
    at: new Date(2026, 8, 30, 14, 55),
    icon: 'check_circle',
    tone: 'success',
    text: 'Bruno completed the task',
  },
];

/** @type { import('@storybook/vue3-vite').Meta<typeof ETimeline> } */
export default {
  title: 'Components/Data/ETimeline',
  component: ETimeline,
  tags: ['autodocs'],
  argTypes: {
    items: { control: 'object' },
    groupByDay: { control: 'boolean' },
    headingLevel: { control: { type: 'number', min: 2, max: 6 } },
    label: { control: 'text' },
  },
  args: {
    items: ITEMS,
    groupByDay: true,
    headingLevel: 3,
    label: 'Task history',
    today: TODAY,
  },
  render: (args) => ({
    components: { ETimeline },
    setup: () => ({ args }),
    template: `<ETimeline v-bind="args"><template #default="{ item }">{{ item.text }}</template></ETimeline>`,
  }),
};

export const Playground = {};

/** Sem agrupar por dia: uma lista só, só com o horário. */
export const SemGrupos = {
  args: { groupByDay: false },
};
