import EReportResult from './EReportResult.vue';
import { catalog, listResult, numberResult, result } from '../../../tests/support/reportFixtures';

/** @type { import('@storybook/vue3-vite').Meta<typeof EReportResult> } */
export default {
  title: 'Components/Data/EReportResult',
  component: EReportResult,
  tags: ['autodocs'],
  argTypes: {
    output: { control: 'select', options: ['TABLE', 'BAR', 'LINE', 'NUMBER'] },
    loading: { control: 'boolean' },
  },
  args: { catalog, result, subject: 'services', output: 'BAR', title: 'Services by month', loading: false },
  render: (args) => ({
    components: { EReportResult },
    setup: () => ({ args }),
    template: `<div style="max-width: 800px;"><EReportResult v-bind="args" /></div>`,
  }),
};

export const Playground = {};
export const Linhas = { args: { output: 'LINE' } };
export const NumeroUnico = { args: { result: numberResult, output: 'NUMBER' } };
/** 120 linhas (paginadas) e cortado pela API. */
export const Tabela = { args: { result: listResult, output: 'TABLE' } };
export const SeriesDemais = {
  args: {
    result: {
      ...result,
      rows: ['Support', 'Sales', 'Billing', 'Legal', 'IT', 'HR', 'Ops'].map((name) => ['2026-07', name, 3]),
      columns: [
        result.columns[0],
        { ...result.columns[1], key: 'department', label: 'Department', type: 'TEXT' },
        result.columns[2],
      ],
    },
  },
};
export const Vazio = { args: { result: { ...result, rows: [] } } };
export const SemExecucao = { args: { result: null } };
