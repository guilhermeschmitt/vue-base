import EDescriptionList from './EDescriptionList.vue';
import EStatusBadge from './EStatusBadge.vue';

const ITEMS = [
  { key: 'code', label: 'Número', value: 'TST-42' },
  { key: 'document', label: 'Documento', value: 'DOC-3144' },
  { key: 'requester', label: 'Solicitante', value: 'Ana Souza' },
  { key: 'registered', label: 'Cadastro', value: '26/09/2026 13:06' },
  { key: 'owner', label: 'Responsável', value: null },
  {
    key: 'description',
    label: 'Descrição',
    value: 'Texto longo ocupando a linha inteira.\nQuebras de linha são mantidas.',
    full: true,
  },
];

/** @type { import('@storybook/vue3-vite').Meta<typeof EDescriptionList> } */
export default {
  title: 'Components/Data/EDescriptionList',
  component: EDescriptionList,
  tags: ['autodocs'],
  argTypes: {
    items: { control: 'object' },
    minColumnWidth: { control: 'text' },
    empty: { control: 'text' },
    loading: { control: 'boolean' },
  },
  args: {
    items: ITEMS,
    minColumnWidth: '12rem',
    empty: '—',
    loading: false,
  },
  render: (args) => ({
    components: { EDescriptionList },
    setup: () => ({ args }),
    template: `<EDescriptionList v-bind="args" />`,
  }),
};

export const Playground = {};

/** Valor vazio mostra `empty` (traço) em vez de sumir — os campos não mudam de lugar entre registros. */
export const ValorVazio = {
  args: {
    items: [
      { key: 'owner', label: 'Responsável', value: null },
      { key: 'doc', label: 'Documento', value: '' },
    ],
  },
};

/** O slot `#<key>` troca só o valor (badge, link, botão); o rótulo continua vindo do item. */
export const SlotPorCampo = {
  render: () => ({
    components: { EDescriptionList, EStatusBadge },
    setup: () => ({
      items: [
        { key: 'code', label: 'Número', value: 'TST-42' },
        { key: 'status', label: 'Situação' },
        { key: 'links', label: 'Vínculos' },
      ],
    }),
    template: `
      <EDescriptionList :items="items">
        <template #status>
          <EStatusBadge value="OPEN" :options="[{ label: 'Aberto', value: 'OPEN', color: 'var(--e-color-primary)' }]" />
        </template>
        <template #links><a href="#">2 serviços vinculados</a></template>
      </EDescriptionList>
    `,
  }),
};

/** `min-column-width` maior = menos colunas por linha. */
export const ColunasLargas = {
  args: { minColumnWidth: '20rem' },
};

export const Carregando = {
  args: { loading: true },
};
