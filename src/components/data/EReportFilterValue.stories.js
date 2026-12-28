import { ref } from 'vue';
import EReportFilterValue from './EReportFilterValue.vue';
import { catalog } from '../../../tests/support/reportFixtures';

const fields = Object.fromEntries(catalog.subjects[0].fields.map((field) => [field.key, field]));

/** @type { import('@storybook/vue3-vite').Meta<typeof EReportFilterValue> } */
export default {
  title: 'Components/Data/EReportFilterValue',
  component: EReportFilterValue,
  tags: ['autodocs'],
  argTypes: {
    operator: { control: 'select', options: ['EQ', 'BETWEEN', 'IN', 'CONTAINS', 'IS_NULL'] },
    disabled: { control: 'boolean' },
  },
  args: { field: fields.registrationDate, operator: 'BETWEEN', label: 'Value', error: '', disabled: false },
  render: (args) => ({
    components: { EReportFilterValue },
    setup() {
      const values = ref([]);
      return { args, values };
    },
    template: `<div style="max-width: 320px; display: grid; gap: 12px;">
      <EReportFilterValue v-bind="args" v-model="values" />
      <code>{{ JSON.stringify(values) }}</code>
    </div>`,
  }),
};

export const Playground = {};
export const Lista = { args: { field: fields.status, operator: 'IN' } };
