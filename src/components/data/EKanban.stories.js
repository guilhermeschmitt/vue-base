import { ref } from 'vue';
import EKanban from './EKanban.vue';

const card = (id, title) => ({ id, title });

function sampleColumns() {
  return [
    {
      key: 'todo',
      title: 'To do',
      icon: 'radio_button_unchecked',
      total: 12,
      hasMore: true,
      items: [card(1, 'Fix the printer'), card(2, 'Order toner'), card(3, 'Call the supplier')],
    },
    { key: 'doing', title: 'Doing', icon: 'pending', total: 1, items: [card(4, 'Replace the router')] },
    { key: 'done', title: 'Done', icon: 'check_circle', total: 0, items: [] },
  ];
}

const cardTemplate = `
  <template #card="{ item }">
    <div style="padding: 12px; background: var(--e-color-surface); border: 1px solid var(--e-color-border); border-radius: var(--e-radius-md);">
      {{ item.title }}
    </div>
  </template>`;

/** @type { import('@storybook/vue3-vite').Meta<typeof EKanban> } */
export default {
  title: 'Components/Data/EKanban',
  component: EKanban,
  tags: ['autodocs'],
  argTypes: {
    height: { control: 'text' },
    columnMinWidth: { control: 'text' },
    draggable: { control: 'boolean' },
    sortable: { control: 'boolean' },
    loadMoreLabel: { control: 'text' },
    emptyText: { control: 'text' },
    skeletonCount: { control: 'number' },
  },
  args: {
    height: '',
    columnMinWidth: '272px',
    draggable: false,
    sortable: true,
    loadMoreLabel: 'Load more',
    emptyText: 'Nothing here',
    skeletonCount: 3,
  },
  render: (args) => ({
    components: { EKanban },
    setup() {
      const columns = ref(sampleColumns());
      let next = 100;
      // "Load more" de mentira: acrescenta dois itens e para quando chega no total.
      function loadMore(key) {
        const column = columns.value.find((item) => item.key === key);
        column.items.push(card(next++, `Loaded task ${next}`), card(next++, `Loaded task ${next}`));
        column.hasMore = column.items.length < column.total;
      }
      return { args, columns, loadMore };
    },
    template: `<EKanban v-bind="args" :columns="columns" @load-more="loadMore">${cardTemplate}</EKanban>`,
  }),
};

export const Playground = {};

/** `loading` numa coluna sem itens mostra skeletons; com itens, só o "Load more" fica carregando. */
export const Carregando = {
  render: (args) => ({
    components: { EKanban },
    setup: () => ({
      args,
      columns: [
        { key: 'todo', title: 'To do', items: [], loading: true },
        {
          key: 'doing',
          title: 'Doing',
          total: 8,
          hasMore: true,
          loading: true,
          items: [card(1, 'Replace the router')],
        },
      ],
    }),
    template: `<EKanban v-bind="args" :columns="columns">${cardTemplate}</EKanban>`,
  }),
};

/**
 * Com `draggable`, os cards mudam de coluna (o array `items` de cada coluna é atualizado) e `move` é
 * emitido. `can-move` aqui só deixa ir pra frente: To do → Doing → Done (durante o arrasto, a coluna
 * que não aceita fica apagada); `can-drag` trava o que já está em Done e `sortable: false` não deixa
 * reordenar dentro da coluna.
 */
export const Arrastar = {
  args: { draggable: true, sortable: false },
  render: (args) => ({
    components: { EKanban },
    setup() {
      const columns = ref(sampleColumns().map((column) => ({ ...column, hasMore: false, total: undefined })));
      const order = ['todo', 'doing', 'done'];
      const canMove = (item, from, to) => from === to || order.indexOf(to) === order.indexOf(from) + 1;
      const canDrag = (item, key) => key !== 'done';
      const last = ref('');
      const onMove = ({ item, from, to }) => (last.value = `${item.title}: ${from} → ${to}`);
      return { args, columns, canMove, canDrag, last, onMove };
    },
    template: `
      <div>
        <EKanban v-bind="args" :columns="columns" :can-move="canMove" :can-drag="canDrag" @move="onMove">${cardTemplate}</EKanban>
        <p style="margin-top: 12px; color: var(--e-color-text-secondary);">{{ last || 'Drag a card forward.' }}</p>
      </div>`,
  }),
};

/** Com `height`, o quadro tem altura fixa e cada coluna rola sozinha. */
export const AlturaFixa = {
  args: { height: '360px' },
};
