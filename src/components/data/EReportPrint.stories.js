import EReportPrint from './EReportPrint.vue';
import { catalog, definition, listResult, result } from '../../../tests/support/reportFixtures';

/** @type { import('@storybook/vue3-vite').Meta<typeof EReportPrint> } */
export default {
  title: 'Components/Data/EReportPrint',
  component: EReportPrint,
  tags: ['autodocs'],
  argTypes: {
    output: { control: 'select', options: ['TABLE', 'BAR', 'LINE', 'PIE', 'NUMBER'] },
  },
  args: {
    catalog,
    definition,
    result,
    period: { from: '2026-07-01', to: '2026-09-30' },
    output: 'BAR',
    title: 'Services by month',
  },
  render: (args) => ({
    components: { EReportPrint },
    setup: () => ({ args }),
    template: `<EReportPrint v-bind="args" />`,
  }),
};

/** Abre a impressão do navegador: a folha sai clara, mesmo com o Storybook no tema escuro. */
export const Playground = {};
/** 120 linhas em várias folhas, com o cabeçalho repetido. */
export const TabelaLonga = {
  args: {
    result: listResult,
    definition: { ...definition, groupBy: [], values: [], columns: ['department'], filters: [] },
    output: 'TABLE',
  },
};
/** Sem resultado, o botão fica desabilitado. */
export const SemExecucao = { args: { result: null } };
