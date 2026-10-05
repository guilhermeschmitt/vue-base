import { ref } from 'vue';
import ECalendar from './ECalendar.vue';

const today = new Date();
const iso = (offset) => {
  const day = new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset);
  return `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`;
};

const EVENTS = [
  { id: 1, title: 'Planning', start: `${iso(0)}T09:00`, end: `${iso(0)}T10:30`, tone: 'primary' },
  { id: 2, title: 'Ana', start: iso(2), end: iso(6), allDay: true, tone: 'success' },
  { id: 3, title: 'Bruno (pending)', start: iso(9), end: iso(13), allDay: true, tone: 'success', pending: true },
  { id: 4, title: 'Carla: doctor', start: `${iso(1)}T14:00`, end: `${iso(1)}T16:00`, tone: 'warning' },
  { id: 5, title: 'Founders day', start: iso(-3), end: iso(-3), allDay: true, tone: 'info', background: true },
];

/** @type { import('@storybook/vue3-vite').Meta<typeof ECalendar> } */
export default {
  title: 'Components/Data/ECalendar',
  component: ECalendar,
  tags: ['autodocs'],
  args: {
    label: 'Team calendar',
    events: EVENTS,
    selectable: true,
    loading: false,
    firstDay: 0,
  },
  render: (args) => ({
    components: { ECalendar },
    setup: () => {
      const view = ref('month');
      const date = ref('');
      const last = ref('');
      return { args, view, date, last };
    },
    template: `
      <div style="max-width: 1100px;">
        <ECalendar
          v-bind="args"
          v-model:view="view"
          v-model:date="date"
          @event-click="last = 'Clicked: ' + $event.title"
          @select="last = 'Selected: ' + JSON.stringify($event)"
        />
        <p style="margin-top: 12px; font-size: 13px;">{{ last }}</p>
      </div>`,
  }),
};

export const Playground = {};

export const Empty = {
  args: { events: [] },
};
