import { ref } from 'vue';
import EDashboardGrid from './EDashboardGrid.vue';
import EIcon from '../icon/EIcon.vue';
import ECard from '../panel/ECard.vue';

const blocks = [
  { key: 1, width: 'FULL', title: 'Services by month' },
  { key: 2, width: 'HALF', title: 'Late services' },
  { key: 3, width: 'HALF', title: 'Errors by type' },
  { key: 4, width: 'THIRD', title: 'Open' },
  { key: 5, width: 'THIRD', title: 'Done' },
  { key: 6, width: 'THIRD', title: 'Cancelled' },
];

/** @type { import('@storybook/vue3-vite').Meta<typeof EDashboardGrid> } */
export default {
  title: 'Components/Data/EDashboardGrid',
  component: EDashboardGrid,
  tags: ['autodocs'],
  argTypes: { draggable: { control: 'boolean' } },
  args: { draggable: true },
  render: (args) => ({
    components: { EDashboardGrid, EIcon, ECard },
    setup() {
      const items = ref([...blocks]);
      return { args, items };
    },
    template: `
      <EDashboardGrid :items="items" :draggable="args.draggable" @reorder="items = $event">
        <template #default="{ item }">
          <ECard>
            <div style="display: flex; gap: var(--e-space-2); color: var(--e-color-text);">
              <EIcon v-if="args.draggable" icon="drag_indicator" class="e-dashboard-grid__handle" aria-hidden="true" />
              {{ item.title }}
            </div>
          </ECard>
        </template>
      </EDashboardGrid>`,
  }),
};

export const Arrastavel = {};
export const SoLeitura = { args: { draggable: false } };
/** Sem espaço, cada bloco ocupa a linha inteira. */
export const Celular = {
  decorators: [() => ({ template: '<div style="max-width: 360px;"><story /></div>' })],
};
