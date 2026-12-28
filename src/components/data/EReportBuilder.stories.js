import { ref, watch } from 'vue';
import EReportBuilder from './EReportBuilder.vue';
import { validateReportDefinition } from '../../utils/report';
import { catalog, definition } from '../../../tests/support/reportFixtures';

/** @type { import('@storybook/vue3-vite').Meta<typeof EReportBuilder> } */
export default {
  title: 'Components/Data/EReportBuilder',
  component: EReportBuilder,
  tags: ['autodocs'],
  argTypes: {
    loading: { control: 'boolean' },
    disabled: { control: 'boolean' },
  },
  args: { catalog, loading: false, disabled: false, modelValue: definition },
  render: (args) => ({
    components: { EReportBuilder },
    setup() {
      const value = ref(args.modelValue);
      const errors = ref({});
      watch(value, (next) => (errors.value = next?.subject ? validateReportDefinition(next, args.catalog) : {}), {
        immediate: true,
      });
      return { args, value, errors };
    },
    template: `<div>
      <EReportBuilder v-bind="args" v-model="value" :errors="errors" />
      <pre style="white-space: pre-wrap; word-break: break-all; font-size: 12px;">{{ JSON.stringify(value) }}</pre>
    </div>`,
  }),
};

export const Playground = {};

/** Consulta nova: só o assunto pra escolher. */
export const Nova = { args: { modelValue: null } };

/** Listagem de registros (`columns`), com um filtro perguntado na execução. */
export const ListaDeRegistros = {
  args: {
    modelValue: {
      ...definition,
      groupBy: [],
      values: [],
      columns: ['department', 'status'],
      filters: [{ field: 'registrationDate', operator: 'BETWEEN', values: [], askOnRun: true }],
      sort: [],
      output: 'TABLE',
    },
  },
};
