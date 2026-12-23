import { ref } from 'vue';
import ETable from './ETable.vue';
import EModalContainer from '../overlay/EModalContainer.vue';
import EToast from '../overlay/EToast.vue';
import ERow from '../layout/ERow.vue';
import ECol from '../layout/ECol.vue';
import EInputText from '../form/EInputText.vue';
import ESelect from '../form/ESelect.vue';
import EButton from '../button/EButton.vue';

const MOCK_DATA = [
  {
    id: 1,
    nomeUsuario: null,
    cartorio: 'Cartório Fake',
    dataInscricao: null,
    participacoes: 0,
    ideias: 1,
    curtidas: 3,
  },
  {
    id: 2,
    nomeUsuario: null,
    cartorio: 'Cartório Testadinnho',
    dataInscricao: null,
    participacoes: 0,
    ideias: 10,
    curtidas: 4,
  },
  {
    id: 3,
    nomeUsuario: null,
    cartorio: 'Cartório Teste',
    dataInscricao: null,
    participacoes: 0,
    ideias: 4,
    curtidas: 3,
  },
];

function createMockService() {
  return {
    pageSize: 10,
    pageSort: null,
    async loadCollection({ page, size }) {
      await new Promise((resolve) => setTimeout(resolve, 400));

      const start = page * size;

      return {
        content: MOCK_DATA.slice(start, start + size),
        totalElements: MOCK_DATA.length,
        pageable: { pageNumber: page },
        size,
      };
    },
    async deleteRecord() {
      await new Promise((resolve) => setTimeout(resolve, 300));
    },
    async downloadExcel() {
      await new Promise((resolve) => setTimeout(resolve, 300));
    },
    async downloadPdf() {
      await new Promise((resolve) => setTimeout(resolve, 300));
    },
  };
}

const HEADERS = [
  { label: 'Nome usuário', field: 'nomeUsuario' },
  { label: 'Cartório', field: 'cartorio' },
  { label: 'Data inscrição', field: 'dataInscricao' },
  { label: 'Qtd. participações', field: 'participacoes', sortable: false },
  { label: 'Ideias cadastradas', field: 'ideias', sortable: false },
  { label: 'Curtidas', field: 'curtidas', sortable: false },
];

const FILTER_COMPONENT = {
  components: { ERow, ECol, EInputText, ESelect },
  data: () => ({
    form: {
      nome: { value: '' },
      cartorio: { value: null },
    },
  }),
  template: `
    <ERow gap="4">
      <ECol :cols="{ base: 16, md: 8 }"><EInputText v-model="form.nome.value" label="Nome do usuário" /></ECol>
      <ECol :cols="{ base: 16, md: 8 }">
        <ESelect
          v-model="form.cartorio.value"
          label="Cartório"
          :options="[{ label: 'Cartório Fake', value: 1 }, { label: 'Cartório Teste', value: 2 }]"
        />
      </ECol>
    </ERow>
  `,
};

/**
 * ETable é uma tabela de dados completa (header de página, filtro,
 * ordenação, paginação, ações de linha, export) — ver JSDoc do componente
 * para a lista completa de props. As histórias abaixo usam um `service`
 * fake (sem backend de verdade) só pra demonstrar o comportamento.
 * @type { import('@storybook/vue3-vite').Meta<typeof ETable> }
 */
export default {
  title: 'Components/Data/ETable',
  component: ETable,
  tags: ['autodocs'],
};

/** Réplica do caso de uso real: header de página, filtro, legenda e export. */
export const Playground = {
  render: () => ({
    components: { ETable, EModalContainer, EToast },
    setup() {
      return {
        service: createMockService(),
        headers: HEADERS,
        filterComponent: FILTER_COMPONENT,
        legenda: [{ label: 'Nunca participou do comitê' }],
      };
    },
    template: `
      <div>
        <ETable
          :page-header="{ title: 'Clientes comitê' }"
          :table-headers="headers"
          :service="service"
          :filter-component="filterComponent"
          :legenda="legenda"
          enable-pdf
          enable-csv
        >
          <template #nomeUsuario="{ item }">{{ item.nomeUsuario || 'Não informado' }}</template>
          <template #dataInscricao="{ item }">{{ item.dataInscricao || 'Não informado' }}</template>
        </ETable>

        <EModalContainer />
        <EToast />
      </div>
    `,
  }),
};

/** Seleção de linhas, reordenação por arrastar, linha expansível e totalizador — com dados locais (`items`), sem `service`. */
export const RecursosAvancados = {
  render: () => ({
    components: { ETable, EModalContainer, EToast },
    setup() {
      return {
        headers: HEADERS,
        items: ref([...MOCK_DATA]),
        detailComponent: {
          props: ['record'],
          template: `<div>Detalhe de <strong>{{ record.cartorio }}</strong></div>`,
        },
      };
    },
    template: `
      <div>
        <ETable
          :table-headers="headers"
          :items="items"
          :detail-component="detailComponent"
          hide-actions
          allow-select
          row-reorder
          show-totalizador
          :valor-total="1234.56"
          :render-result-text-header="false"
          @row-reorder="({ value }) => (items = value)"
        />

        <EModalContainer />
        <EToast />
      </div>
    `,
  }),
};

const MONTHS = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

/**
 * Colunas fixas (`freeze` no header) e alinhamento (`align`): com muitas colunas, o nome fica preso na
 * esquerda e o total na direita enquanto os meses rolam na horizontal.
 */
export const ColunasFixas = {
  render: () => ({
    components: { ETable },
    setup() {
      const items = MOCK_DATA.map((row) => {
        const months = Object.fromEntries(MONTHS.map((month, index) => [month, (row.id * 7 + index * 3) % 20]));
        return { ...row, ...months, total: Object.values(months).reduce((sum, value) => sum + value, 0) };
      });

      return {
        items,
        headers: [
          { label: 'Cartório', field: 'cartorio', freeze: 'left' },
          ...MONTHS.map((month) => ({ label: month, field: month, align: 'right' })),
          { label: 'Total', field: 'total', freeze: 'right', align: 'right' },
        ],
      };
    },
    template: `
      <div style="max-width: 640px">
        <ETable :table-headers="headers" :items="items" :render-result-text-header="false" :paginator="false" :stateful="false" hide-actions />
      </div>
    `,
  }),
};

// `#header-<field>`: cabeçalho customizado (label + ação da coluna). O slot substitui o label inteiro.
export const CabecalhoCustomizado = {
  render: () => ({
    components: { ETable, EButton },
    setup() {
      return {
        items: MOCK_DATA,
        headers: [
          { label: 'Cartório', field: 'cartorio' },
          { label: 'Ideias', field: 'ideias' },
        ],
        onClick: () => window.alert('Ação da coluna'),
      };
    },
    template: `
      <ETable :table-headers="headers" :items="items" :render-result-text-header="false" :paginator="false" :stateful="false" hide-actions>
        <template #header-ideias="{ header }">
          <span style="display: inline-flex; align-items: center; gap: 4px">
            {{ header.label }}
            <EButton icon="edit" label="Editar coluna" ghost rounded size="small" @click="onClick" />
          </span>
        </template>
      </ETable>
    `,
  }),
};
