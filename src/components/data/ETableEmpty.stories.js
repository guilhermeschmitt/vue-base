import ETableEmpty from './ETableEmpty.vue';

/** @type { import('@storybook/vue3-vite').Meta<typeof ETableEmpty> } */
export default {
  title: 'Components/Data/ETableEmpty',
  component: ETableEmpty,
  tags: ['autodocs'],
  argTypes: {
    showEmptyFilterText: { control: 'boolean' },
    emptyFilterText: { control: 'text' },
    emptyCollectionText: { control: 'text' },
  },
  args: {
    showEmptyFilterText: false,
    emptyCollectionText: 'Nenhum registro encontrado.',
  },
};

export const Playground = {};

/** Estado antes da primeira busca, quando o `ETable` usa `filterBeforeLoad`. */
export const AguardandoFiltro = {
  args: {
    showEmptyFilterText: true,
    emptyFilterText: 'Para exibir os registros, realize a busca utilizando os filtros acima.',
  },
};
