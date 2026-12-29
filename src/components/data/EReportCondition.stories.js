import { ref } from 'vue';
import EReportCondition from './EReportCondition.vue';
import { reportHavingField, reportHavingOperators } from '../../utils/report';
import { catalog } from '../../../tests/support/reportFixtures';

const subject = catalog.subjects[0];
const fields = Object.fromEntries(subject.fields.map((field) => [field.key, field]));
const count = reportHavingField('COUNT', subject);

/** @type { import('@storybook/vue3-vite').Meta<typeof EReportCondition> } */
export default {
  title: 'Components/Data/EReportCondition',
  component: EReportCondition,
  tags: ['autodocs'],
  argTypes: {
    disabled: { control: 'boolean' },
  },
  args: { field: fields.registrationDate, operators: null, disabled: false },
  render: (args) => ({
    components: { EReportCondition },
    setup() {
      const condition = ref({ operator: 'EQ', values: [], askOnRun: false });
      return { args, condition };
    },
    template: `<div style="max-width: 480px; display: grid; gap: 12px;">
      <EReportCondition v-bind="args" v-model="condition" />
      <code>{{ JSON.stringify(condition) }}</code>
    </div>`,
  }),
};

export const Playground = {};

/** Filtro pelo resultado: só comparações. */
export const Resultado = { args: { field: count, operators: reportHavingOperators(count.type) } };
