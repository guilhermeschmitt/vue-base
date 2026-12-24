<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useTable } from '../../composables/table';
import { useToast } from '../../composables/toast';
import { currencyFormatter } from '../../utils/currencyFormatter';
import EHeader from '../misc/EHeader.vue';
import ESubHeader from '../misc/ESubHeader.vue';
import ECard from '../panel/ECard.vue';
import EButton from '../button/EButton.vue';
import EViewButton from '../button/EViewButton.vue';
import EEditButton from '../button/EEditButton.vue';
import EDeleteButton from '../button/EDeleteButton.vue';
import EActionMenu from '../overlay/EActionMenu.vue';
import { usePermission } from '../../composables/permission';
import EIcon from '../icon/EIcon.vue';
import ESelect from '../form/ESelect.vue';
import ECheckboxBox from '../form/internal/ECheckboxBox.vue';
import EFilter from './EFilter.vue';
import ELegenda from './ELegenda.vue';
import ETableEmpty from './ETableEmpty.vue';
import EStatus from './EStatus.vue';
import ESkeleton from '../panel/ESkeleton.vue';

/**
 * ETable — tabela de dados completa: cabeçalho de página opcional, barra de
 * filtro (`EFilter`), ordenação/paginação/seleção/reordenação de linhas,
 * linhas expansíveis, coluna de ações com `EViewButton`/`EEditButton`/
 * `EDeleteButton` embutidos, export para PDF/Excel e sincronização de
 * página/ordenação/filtros com a query string da rota (via `useTable`).
 *
 * Não depende de nenhuma lib de UI de terceiros — é uma `<table>` nativa,
 * estilizada 100% com os tokens `--e-*` da lib (mesmo espírito de
 * `EInputDate`/`ESelect`, que também não usam libs externas).
 *
 * `service` segue o mesmo contrato do `CrudService`: precisa de
 * `loadCollection`/`deleteRecord`; `downloadExcel(filters, filename)`/
 * `downloadPdf(filters, filename)` são opcionais, só necessários se
 * `enableCsv`/`enablePdf` forem usados.
 *
 * @example Básico
 * <ETable :service="usuariosService" :table-headers="[{ label: 'Nome', field: 'nome' }]" />
 *
 * @example Com header de página, filtro e ações customizadas
 * <ETable
 *   :page-header="{ title: 'Usuários', createRoute: 'usuarios.usuarios.create' }"
 *   :filter-component="UsuariosFilter"
 *   :table-headers="headers"
 *   :service="usuariosService"
 * >
 *   <template #acoes="{ item }">
 *     <EViewButton :params="{ id: item.id }" />
 *   </template>
 * </ETable>
 *
 * `#acoes` substitui a coluna de ações inteira (inclusive o delete embutido,
 * que só existe dentro do ETable). Pra só *acrescentar* ações mantendo
 * Visualizar/Editar/Excluir padrão, use a prop `extraActions` — viram um
 * menu "..." (`EActionMenu`) depois do Excluir.
 *
 * @example Ações extras num menu "..."
 * <ETable
 *   :service="service"
 *   :table-headers="headers"
 *   :extra-actions="[{ label: 'Clonar', icon: 'content_copy', permission: 'CREATE_X', onClick: clone }]"
 * />
 */
const props = defineProps({
  /**
   * Colunas da tabela: `{ label, field, sortable?, sortField?, type?, classTh?, classTd?, align?, freeze? }`.
   * - `align`: `'left'` (padrão), `'center'` ou `'right'` — cabeçalho e células da coluna.
   * - `freeze`: `'left'` ou `'right'` — a coluna fica fixa naquela borda enquanto o resto rola na
   *   horizontal (várias colunas fixas do mesmo lado empilham na ordem em que aparecem; na direita,
   *   ficam antes da coluna de ações). Uma sombra separa a coluna fixa do conteúdo que passa por baixo.
   *
   * Conteúdo das células: slot com o nome do `field` (`#nome="{ item, index }"`). Conteúdo do cabeçalho:
   * slot `#header-<field>="{ header }"` — substitui o label inteiro (ex.: label + botões de ação da
   * coluna); coluna com esse slot não ordena pelo clique no cabeçalho.
   */
  tableHeaders: {
    type: Array,
    required: true,
  },

  /** Props do `EHeader` (título da página etc.). Se não for passado, o EHeader não é renderizado. */
  pageHeader: {
    type: Object,
    default: null,
  },

  // ---- coluna de ações ----

  /** Esconde a coluna de ações inteira. */
  hideActions: {
    type: Boolean,
    default: false,
  },

  /** Cabeçalho da coluna de ações (ex.: `"Actions"` numa tela em inglês). */
  actionsLabel: {
    type: String,
    default: 'Ações',
  },

  /** Esconde o botão de visualizar. */
  hideViewBtn: {
    type: Boolean,
    default: false,
  },

  /** Esconde o botão de editar. */
  hideEditBtn: {
    type: Boolean,
    default: false,
  },

  /** Esconde o botão de excluir: em todas as linhas (booleano) ou só nas em que `(item) => boolean` der verdadeiro. */
  hideDeleteBtn: {
    type: [Boolean, Function],
    default: false,
  },

  /**
   * Ações secundárias de cada linha, num menu "..." (`EActionMenu`) depois do
   * Excluir: `{ label, icon?, onClick(item), permission?, disabled?(item),
   * disabledReason?, hidden?(item), danger?, divider? }[]`. `permission`
   * segue o mesmo contrato das outras props de permissão (booleano ou chave
   * checada via `usePermission()`) — sem permissão, o item fica desabilitado,
   * igual aos botões padrão. `hidden(item)` tira o item só daquela linha; se
   * nenhum item sobrar, o "..." não aparece.
   */
  extraActions: {
    type: Array,
    default: () => [],
  },

  /** Permissão para o botão de visualizar — booleano já resolvido, ou uma chave (string/array) checada via `usePermission()`. Só repassada pro `EViewButton`, ver lá. */
  viewPermission: {
    type: [Boolean, String, Array],
    default: true,
  },

  /** Permissão para o botão de editar — booleano já resolvido, ou uma chave (string/array) checada via `usePermission()`. Só repassada pro `EEditButton`, ver lá. */
  editPermission: {
    type: [Boolean, String, Array],
    default: true,
  },

  /** Permissão para o botão de excluir — booleano já resolvido, ou uma chave (string/array) checada via `usePermission()`. Só repassada pro `EDeleteButton`, ver lá. */
  deletePermission: {
    type: [Boolean, String, Array],
    default: true,
  },

  /** Função `(item) => boolean` — desabilita o botão de visualizar por linha. */
  disableViewBtn: {
    type: Function,
    default: () => false,
  },

  /** Função `(item) => boolean` — desabilita o botão de editar por linha. */
  disableEditBtn: {
    type: Function,
    default: () => false,
  },

  /** Função `(item) => boolean` — desabilita o botão de excluir por linha. */
  disableDeleteBtn: {
    type: Function,
    default: () => false,
  },

  /** Função `(item) => string` — texto exibido quando o botão de visualizar está desabilitado. */
  disableViewBtnReason: {
    type: Function,
    default: () => '',
  },

  /** Função `(item) => string` — texto exibido quando o botão de editar está desabilitado. */
  disableEditBtnReason: {
    type: Function,
    default: () => '',
  },

  /** Função `(item) => string` — texto exibido quando o botão de excluir está desabilitado. */
  disableDeleteBtnReason: {
    type: Function,
    default: () => '',
  },

  /** Título do modal de confirmação de exclusão. */
  deleteConfirmTitle: {
    type: String,
    default: 'Excluir registro?',
  },

  /** Mensagem do modal de confirmação de exclusão. */
  deleteConfirmMessage: {
    type: String,
    default: 'Essa ação não pode ser desfeita.',
  },

  /** Sobrescreve a exclusão padrão (`service.deleteRecord(id)`) — recebe o `id` do registro. */
  onDeleteRecord: {
    type: Function,
    default: null,
  },

  // ---- seleção / reordenação / expansão ----

  /** Habilita a coluna de seleção (checkbox). */
  allowSelect: {
    type: Boolean,
    default: false,
  },

  /**
   * Modo de seleção.
   * @values 'multiple' | 'single'
   */
  selectionMode: {
    type: String,
    default: 'multiple',
    validator: (value) => ['multiple', 'single'].includes(value),
  },

  /** Exibe o checkbox de "selecionar todos" no cabeçalho (só com `selectionMode: 'multiple'`). */
  selectAll: {
    type: Boolean,
    default: true,
  },

  /** Função `(item) => boolean` — impede a seleção de uma linha específica. */
  disableSelection: {
    type: Function,
    default: () => false,
  },

  /** Habilita reordenação de linhas por arrastar (emite `row-reorder`). */
  rowReorder: {
    type: Boolean,
    default: false,
  },

  /** Componente renderizado na linha de detalhe expansível — recebe `record` (o item da linha). */
  detailComponent: {
    type: Object,
    default: null,
  },

  // ---- carregamento / dados ----

  /** Serviço (mesmo contrato do `CrudService`) usado para carregar/excluir/exportar. */
  service: {
    type: Object,
    default: () => ({}),
  },

  /** Sincroniza página/ordenação/filtros com a query string da rota atual. */
  stateful: {
    type: Boolean,
    default: true,
  },

  /** Carrega a coleção automaticamente ao montar. */
  loadOnInit: {
    type: Boolean,
    default: true,
  },

  /** Exige que o usuário busque pelo menos uma vez (via `EFilter`) antes de carregar. */
  filterBeforeLoad: {
    type: Boolean,
    default: false,
  },

  /** Ao limpar o filtro, também limpa a ordenação atual. */
  clearSortOnClearFilters: {
    type: Boolean,
    default: false,
  },

  /** Callback `(collection, filters) => void`, chamado depois de cada carregamento bem-sucedido. */
  loaded: {
    type: Function,
    default: null,
  },

  /** Usa esse array como os dados da tabela diretamente, sem passar pelo `service` (ordenação/paginação ficam por conta de quem usa). */
  items: {
    type: Array,
    default: null,
  },

  // ---- header "Resultados" ----

  /** Exibe o cabeçalho "Resultados" (título + legenda + export) acima da tabela. */
  renderResultTextHeader: {
    type: Boolean,
    default: true,
  },

  /** Texto do cabeçalho de resultados. */
  resultText: {
    type: String,
    default: 'Resultados',
  },

  /** Itens da legenda (ver `ELegenda`). */
  legenda: {
    type: Array,
    default: () => [],
  },

  /** Habilita o botão de exportar PDF (chama `service.downloadPdf`). */
  enablePdf: {
    type: Boolean,
    default: false,
  },

  /** Habilita o botão de exportar Excel (chama `service.downloadExcel`). */
  enableCsv: {
    type: Boolean,
    default: false,
  },

  /** Nome de arquivo (sem extensão) usado nas exportações. */
  exportFilename: {
    type: String,
    default: 'relatorio',
  },

  // ---- card / vazio ----

  /** Remove fundo/borda/sombra do `ECard` que envolve a tabela. */
  cardTransparent: {
    type: Boolean,
    default: false,
  },

  /** Tira o padding do `ECard` da tabela — com `card-transparent`, pra tabela dentro de outro card alinhar com o título dele. */
  cardFlush: {
    type: Boolean,
    default: false,
  },

  /** Esconde o `ECard` da tabela inteiro quando não há registros e não está carregando. */
  hideTable: {
    type: Boolean,
    default: false,
  },

  /** Mensagem de uma linha quando a busca não retorna registros (sem `emptyTitle`/`emptyDescription`). */
  emptyMessage: {
    type: String,
    default: 'No records found.',
  },

  /** Ícone (Material Symbols) do vazio — ex.: o do recurso listado. */
  emptyIcon: {
    type: String,
    default: 'inbox',
  },

  /** Título do vazio (`EEmptyState`); com ele (ou `emptyDescription`), o `emptyMessage` sai. */
  emptyTitle: {
    type: String,
    default: '',
  },

  /** Texto de apoio do vazio. O slot `#empty` vira a ação dele (ex.: um botão). */
  emptyDescription: {
    type: String,
    default: '',
  },

  /** Mensagem exibida antes da primeira busca, quando `filterBeforeLoad` é `true`. */
  emptyFilterText: {
    type: String,
    default: 'Use the filters above to search.',
  },

  // ---- filtro ----

  /**
   * Componente com os campos de filtro (renderizado dentro do `EFilter`). Se não for passado, o `EFilter` não é renderizado.
   *
   * Precisa expor, via `defineExpose`:
   * - `form` — objeto reativo com uma chave por campo, cada uma `{ value, condition, required?, type? }` (mesmo formato consumido por `Filter.fromObject`). `required: true` bloqueia o "Buscar" enquanto esse campo estiver vazio (ver `requireFilledFilter`); `type: 'boolean' | 'number' | 'date' | 'dateRange'` é opcional e só importa pra restaurar o valor certo da query string (F5) — sem `type`, o valor volta como string (padrão, serve pra texto).
   * - `clear` — função que reseta `form` de volta pro estado vazio (ex.: usando `resetFilterForm(form)`, exportado pela lib) — chamada pelo botão "Limpar" do `EFilter` antes de recarregar a lista sem filtro.
   *
   * @example
   * ```js
   * // MeuFiltro.vue
   * import { FILTER_TYPE, resetFilterForm } from '@guilherme/vue-base';
   *
   * const form = reactive({
   *   nome: { value: '', condition: FILTER_TYPE.CONTAINS },
   *   ativo: { value: null, condition: FILTER_TYPE.EQUAL, type: 'boolean' },
   * });
   *
   * function clear() {
   *   resetFilterForm(form);
   * }
   *
   * defineExpose({ form, clear });
   * ```
   */
  filterComponent: {
    type: [String, Object],
    default: null,
  },

  /** Esconde o `EFilter`, mesmo que `filterComponent` seja passado. */
  hideFilter: {
    type: Boolean,
    default: false,
  },

  /** Estado inicial (expandido/recolhido) do `EFilter`. */
  filterExpanded: {
    type: Boolean,
    default: true,
  },

  /** Exige pelo menos um campo do filtro preenchido pra buscar (e qualquer campo marcado `required: true` no form do filtro) — bloqueia o clique em "Buscar" com um toast em vez de fazer a requisição. */
  requireFilledFilter: {
    type: Boolean,
    default: true,
  },

  /** Texto do botão de buscar do `EFilter`. */
  searchButtonCaption: {
    type: String,
    default: 'Buscar',
  },

  /** Texto do botão de limpar do `EFilter`. */
  clearButtonCaption: {
    type: String,
    default: 'Limpar',
  },

  // ---- paginação ----

  /** Exibe o rodapé de paginação. */
  paginator: {
    type: Boolean,
    default: true,
  },

  // ---- totalizador / rodapé ----

  /** Exibe o totalizador abaixo da tabela. */
  showTotalizador: {
    type: Boolean,
    default: false,
  },

  /** Rótulo do totalizador. */
  labelTotal: {
    type: String,
    default: 'Valor total',
  },

  /** Valor do totalizador (formatado como moeda BRL). */
  valorTotal: {
    type: Number,
    default: null,
  },
});

const emit = defineEmits(['selection-change', 'pdf', 'csv', 'row-reorder']);

const toast = useToast();
const { hasPermission } = usePermission();

function isDeleteHidden(item) {
  return typeof props.hideDeleteBtn === 'function' ? props.hideDeleteBtn(item) : props.hideDeleteBtn;
}

// Traduz `extraActions` (declarado uma vez pra tabela toda) nos itens do `EActionMenu` de uma
// linha: resolve `hidden`/`disabled`/`permission` contra o registro e amarra o `onClick` a ele.
function extraActionItems(item) {
  return props.extraActions
    .filter((action) => !action.hidden?.(item))
    .map((action) => {
      if (action.divider) return { divider: true };
      return {
        label: action.label,
        icon: action.icon,
        danger: action.danger,
        disabled: !hasPermission(action.permission ?? true) || !!action.disabled?.(item),
        disabledReason: action.disabledReason,
        onClick: () => action.onClick?.(item),
      };
    });
}

const {
  filtered,
  collection,
  loading,
  loadingPdf,
  loadingExcel,
  totalRecords,
  options,
  sizeOptions,
  showEmptyFilterText,
  loadCollection,
  onPage,
  onSort,
  onFilter,
  onDeleteRecord: handleDeleteRecord,
  setParams,
  setLoading,
  validateFilters,
  downloadExcel,
  downloadPdf,
} = useTable(
  {
    filterBeforeLoad: props.filterBeforeLoad,
    loaded: props.loaded,
    onDeleteRecord: props.onDeleteRecord,
  },
  {
    service: props.service,
    stateful: props.stateful,
  },
);

const filterComponentRef = ref(null);
const filterExpandedModel = ref(props.filterExpanded);
const selectedItems = ref([]);
const expandedItems = ref([]);
const dragIndex = ref(null);
const scrollRef = ref(null);
const tableRef = ref(null);
const showScrollShadow = ref(false);

const filterRef = computed(() => filterComponentRef.value);

const getRecords = computed(() => (props.items ? props.items : collection.value));

const columns = computed(() => props.tableHeaders);

const accessoryColumnCount = computed(
  () => (props.rowReorder ? 1 : 0) + (props.detailComponent ? 1 : 0) + (props.allowSelect ? 1 : 0),
);

const totalColumnCount = computed(
  () => accessoryColumnCount.value + columns.value.length + (props.hideActions ? 0 : 1),
);

const showThead = computed(() => loading.value || getRecords.value.length > 0);

// Larguras variando por linha/coluna (55%-90%, num ciclo de 4) em vez de uma
// largura fixa pra toda barrinha — parece mais "texto real prestes a
// aparecer" do que uma grade uniforme de retângulos idênticos.
const SKELETON_WIDTHS = ['90%', '65%', '80%', '55%'];

function skeletonCellWidth(row, col) {
  return SKELETON_WIDTHS[(row + col) % SKELETON_WIDTHS.length];
}

// ---- ordenação ----

function sortIcon(header) {
  const field = header.sortField ?? header.field;

  if (options.sort?.field?.[0] !== field) return 'swap_vert';

  return options.sort.type === 'asc' ? 'arrow_upward' : 'arrow_downward';
}

function handleSort(header) {
  if (props.items || header.sortable === false) return;

  const field = header.sortField ?? header.field;
  const isCurrent = options.sort?.field?.[0] === field;
  const nextOrder = isCurrent && options.sort.type === 'asc' ? -1 : 1;

  onSort({ sortField: field, sortOrder: nextOrder });
}

// ---- seleção ----

const selectableRecords = computed(() => getRecords.value.filter((item) => !props.disableSelection(item)));

function isSelected(item) {
  return selectedItems.value.includes(item);
}

function toggleSelection(item) {
  if (props.disableSelection(item)) return;

  if (props.selectionMode === 'single') {
    selectedItems.value = isSelected(item) ? [] : [item];
    return;
  }

  selectedItems.value = isSelected(item)
    ? selectedItems.value.filter((el) => el !== item)
    : [...selectedItems.value, item];
}

const allSelected = computed(
  () => selectableRecords.value.length > 0 && selectableRecords.value.every((item) => isSelected(item)),
);

function toggleSelectAll() {
  selectedItems.value = allSelected.value
    ? selectedItems.value.filter((item) => !selectableRecords.value.includes(item))
    : [...new Set([...selectedItems.value, ...selectableRecords.value])];
}

watch(selectedItems, (value) => emit('selection-change', value));

// ---- expansão ----

function isExpanded(item) {
  return expandedItems.value.includes(item);
}

function toggleExpand(item) {
  expandedItems.value = isExpanded(item)
    ? expandedItems.value.filter((el) => el !== item)
    : [...expandedItems.value, item];
}

// ---- reordenação (drag nativo) ----

function handleDragStart(index) {
  dragIndex.value = index;
}

function handleDrop(index) {
  if (dragIndex.value === null || dragIndex.value === index) {
    dragIndex.value = null;
    return;
  }

  const value = [...getRecords.value];
  const [moved] = value.splice(dragIndex.value, 1);
  value.splice(index, 0, moved);

  emit('row-reorder', { dragIndex: dragIndex.value, dropIndex: index, value });
  dragIndex.value = null;
}

// ---- campo aninhado ----

function resolveField(item, fieldPath) {
  if (!item || !fieldPath) return null;

  return fieldPath.split('.').reduce((acc, key) => (acc == null ? acc : acc[key]), item);
}

// ---- filtro ----

function handleSearch() {
  const filterValue = filterRef.value?.form;

  if (props.requireFilledFilter) {
    const validation = validateFilters(filterValue);

    if (!validation.valid) {
      toast.error(
        validation.reason === 'required'
          ? 'Preencha os filtros obrigatórios para buscar.'
          : 'Preencha pelo menos um filtro para buscar.',
      );
      return;
    }
  }

  onFilter(filterValue, true);
}

function handleClearFilters() {
  filterRef.value?.clear?.();
  const filterValue = filterRef.value?.form;
  onFilter(filterValue, false, { clearSort: props.clearSortOnClearFilters });
}

// ---- exportação ----

function handleDownloadCsv() {
  emit('csv');
  downloadExcel(props.exportFilename);
}

function handleDownloadPdf() {
  emit('pdf');
  downloadPdf(props.exportFilename);
}

// ---- paginação ----

const pageStart = computed(() => (totalRecords.value === 0 ? 0 : options.page * options.size + 1));
const pageEnd = computed(() => Math.min(pageStart.value + options.size - 1, totalRecords.value));
const totalPages = computed(() => Math.max(1, Math.ceil(totalRecords.value / options.size)));
const currentPage = computed(() => options.page + 1);

const pageNumbers = computed(() => {
  const windowSize = 5;
  let start = Math.max(1, currentPage.value - Math.floor(windowSize / 2));
  const end = Math.min(totalPages.value, start + windowSize - 1);
  start = Math.max(1, end - windowSize + 1);

  return Array.from({ length: end - start + 1 }, (_, i) => start + i);
});

function goToPage(page) {
  if (page < 1 || page > totalPages.value || page === currentPage.value) return;
  onPage({ page: page - 1, rows: options.size });
}

const pageSizeModel = computed({
  get: () => options.size,
  set: (size) => onPage({ page: 0, rows: size }),
});

// ---- scroll shadow (coluna de ações fixa) ----

function handleScroll() {
  const el = scrollRef.value;
  if (!el) return;

  showScrollShadow.value = el.scrollWidth - el.scrollLeft - el.clientWidth > 4;
  scrolledFromLeft.value = el.scrollLeft > 4;
}

// ---- colunas fixas (`freeze` no header) ----

// Deslocamento (px) de cada coluna fixa: a soma das larguras das colunas fixas entre ela e a borda
// (na direita, a coluna de ações também conta). Medido no DOM porque a largura vem do conteúdo.
const freezeOffsets = ref({});
const scrolledFromLeft = ref(false);
const hasFrozenColumns = computed(() => columns.value.some((header) => header.freeze));

// Colunas fixas que encostam no conteúdo que rola — só elas ganham a sombra de separação.
const frozenEdges = computed(() => {
  const left = columns.value.filter((header) => header.freeze === 'left');
  const right = columns.value.filter((header) => header.freeze === 'right');
  return new Set([left[left.length - 1]?.field, right[0]?.field].filter(Boolean));
});

function measureFrozenColumns() {
  const table = tableRef.value;
  if (!table || !hasFrozenColumns.value) return;

  const widthOf = (field) => table.querySelector(`thead th[data-freeze-field="${field}"]`)?.offsetWidth || 0;
  const offsets = {};

  let left = 0;
  columns.value
    .filter((header) => header.freeze === 'left')
    .forEach((header) => {
      offsets[header.field] = left;
      left += widthOf(header.field);
    });

  let right = props.hideActions ? 0 : table.querySelector('thead th.e-table__col-actions')?.offsetWidth || 0;
  [...columns.value]
    .reverse()
    .filter((header) => header.freeze === 'right')
    .forEach((header) => {
      offsets[header.field] = right;
      right += widthOf(header.field);
    });

  freezeOffsets.value = offsets;
}

function columnClass(header, headerCell) {
  const classes = [headerCell ? header.classTh : header.classTd];
  if (header.align && header.align !== 'left') classes.push(`e-table__align--${header.align}`);
  if (header.freeze) {
    classes.push('e-table__col-frozen', `e-table__col-frozen--${header.freeze}`);
    const scrolled = header.freeze === 'left' ? scrolledFromLeft.value : showScrollShadow.value;
    if (scrolled && frozenEdges.value.has(header.field)) classes.push('e-table__col-frozen--shadow');
  }
  return classes;
}

function columnStyle(header) {
  if (!header.freeze) return undefined;
  return { [header.freeze]: `${freezeOffsets.value[header.field] ?? 0}px` };
}

let frozenResizeObserver = null;

watch([columns, getRecords, () => props.hideActions, loading], () => nextTick(measureFrozenColumns));

onBeforeUnmount(() => frozenResizeObserver?.disconnect());

onMounted(async () => {
  handleScroll();

  // A largura das colunas muda com o conteúdo (e com a janela) — a tabela muda junto.
  if (typeof ResizeObserver !== 'undefined' && tableRef.value) {
    frozenResizeObserver = new ResizeObserver(() => {
      measureFrozenColumns();
      handleScroll();
    });
    frozenResizeObserver.observe(tableRef.value);
  }

  if (props.stateful) {
    setParams(filterRef.value?.form);
  }

  if (props.loadOnInit && !props.items) {
    await loadCollection();
  }

  handleScroll();
});

defineExpose({
  filtered,
  filterRef,
  totalRecords,
  selectedItems,
  loadCollection,
  downloadExcel,
  downloadPdf,
  loading,
  collection,
  setLoading,
  options,
});
</script>

<template>
  <div class="e-table">
    <EHeader
      v-if="pageHeader"
      :title="pageHeader.title"
      :sub-title="pageHeader.subTitle"
      :section="pageHeader.section"
      :with-back-link="pageHeader.withBackLink"
      :go-back="pageHeader.goBack"
      :create-route="pageHeader.createRoute"
      :params="pageHeader.params"
      :button-label="pageHeader.buttonLabel"
      :create-permission="pageHeader.createPermission"
    />

    <EFilter
      v-if="!hideFilter && filterComponent"
      v-model:expanded="filterExpandedModel"
      :search-button-caption="searchButtonCaption"
      :clear-button-caption="clearButtonCaption"
      :loading="loading"
      @search="handleSearch"
      @clear="handleClearFilters"
    >
      <component :is="filterComponent" ref="filterComponentRef" />
    </EFilter>

    <ECard
      v-if="!hideTable || getRecords.length > 0 || loading"
      :transparent="cardTransparent"
      :flush="cardFlush"
      hide-footer-divider
    >
      <ESubHeader v-if="renderResultTextHeader" :title="resultText">
        <template v-if="!loading && getRecords.length > 0" #actions>
          <ELegenda :legenda="legenda" />

          <div v-if="enableCsv || enablePdf" class="e-table__export">
            <EButton
              v-if="enableCsv"
              icon="description"
              ghost
              rounded
              label="Exportar Excel"
              :loading="loadingExcel"
              :disabled="loadingExcel || loadingPdf"
              @click="handleDownloadCsv"
            />
            <EButton
              v-if="enablePdf"
              icon="download"
              ghost
              rounded
              label="Exportar PDF"
              :loading="loadingPdf"
              :disabled="loadingExcel || loadingPdf"
              @click="handleDownloadPdf"
            />
          </div>
        </template>
      </ESubHeader>

      <div ref="scrollRef" class="e-table__scroll" @scroll="handleScroll">
        <table ref="tableRef" class="e-table__table">
          <thead v-if="showThead">
            <tr>
              <th v-if="rowReorder" class="e-table__col-accessory" />
              <th v-if="detailComponent" class="e-table__col-accessory" />

              <th v-if="allowSelect" class="e-table__col-accessory">
                <button
                  v-if="selectionMode === 'multiple' && selectAll"
                  type="button"
                  role="checkbox"
                  class="e-table__select-all"
                  :aria-checked="allSelected"
                  aria-label="Selecionar todos"
                  @click="toggleSelectAll"
                >
                  <ECheckboxBox :checked="allSelected" />
                </button>
              </th>

              <th
                v-for="header in columns"
                :key="header.field"
                :class="columnClass(header, true)"
                :style="columnStyle(header)"
                :data-freeze-field="header.freeze ? header.field : undefined"
                :aria-sort="
                  options.sort?.field?.[0] === (header.sortField ?? header.field)
                    ? options.sort.type === 'asc'
                      ? 'ascending'
                      : 'descending'
                    : undefined
                "
              >
                <slot v-if="$slots[`header-${header.field}`]" :name="`header-${header.field}`" :header="header" />
                <button
                  v-else-if="header.sortable !== false && !items"
                  type="button"
                  class="e-table__sort"
                  @click="handleSort(header)"
                >
                  {{ header.label }}
                  <EIcon :icon="sortIcon(header)" size="small" />
                </button>
                <template v-else>{{ header.label }}</template>
              </th>

              <th v-if="!hideActions" class="e-table__col-actions">{{ actionsLabel }}</th>
            </tr>
          </thead>

          <tbody>
            <template v-if="loading">
              <tr v-for="n in options.size" :key="`skeleton-${n}`">
                <td v-for="c in totalColumnCount" :key="c">
                  <ESkeleton height="14px" :width="skeletonCellWidth(n, c)" />
                </td>
              </tr>
            </template>

            <template v-else>
              <template v-for="(item, index) in getRecords" :key="item.id ?? index">
                <tr
                  :class="{ 'e-table__row--selected': allowSelect && isSelected(item) }"
                  :draggable="rowReorder"
                  @dragstart="handleDragStart(index)"
                  @dragover.prevent
                  @drop="handleDrop(index)"
                >
                  <td v-if="rowReorder" class="e-table__col-accessory">
                    <EIcon icon="drag_indicator" class="e-table__drag-handle" />
                  </td>

                  <td v-if="detailComponent" class="e-table__col-accessory">
                    <button
                      type="button"
                      class="e-table__expand"
                      :aria-expanded="isExpanded(item)"
                      aria-label="Expandir linha"
                      @click="toggleExpand(item)"
                    >
                      <EIcon :icon="isExpanded(item) ? 'expand_less' : 'expand_more'" />
                    </button>
                  </td>

                  <td v-if="allowSelect" class="e-table__col-accessory">
                    <button
                      type="button"
                      role="checkbox"
                      class="e-table__select-all"
                      :aria-checked="isSelected(item)"
                      aria-label="Selecionar linha"
                      :disabled="disableSelection(item)"
                      @click="toggleSelection(item)"
                    >
                      <ECheckboxBox :checked="isSelected(item)" :disabled="disableSelection(item)" />
                    </button>
                  </td>

                  <td
                    v-for="header in columns"
                    :key="header.field"
                    :class="columnClass(header, false)"
                    :style="columnStyle(header)"
                  >
                    <slot v-if="$slots[header.field]" :name="header.field" :item="item" :index="index" />
                    <EStatus v-else-if="header.type === 'boolean'" :value="!!resolveField(item, header.field)" />
                    <template v-else>{{ resolveField(item, header.field) }}</template>
                  </td>

                  <td v-if="!hideActions" class="e-table__col-actions">
                    <div class="e-table__actions" :class="{ 'e-table__actions--shadow': showScrollShadow }">
                      <slot v-if="$slots.acoes" name="acoes" :item="item" :index="index" />
                      <template v-else>
                        <EViewButton
                          v-if="!hideViewBtn"
                          :params="{ id: item.id }"
                          :permission="viewPermission"
                          :disabled="disableViewBtn(item)"
                          :disabled-reason="disableViewBtnReason(item)"
                        />
                        <EEditButton
                          v-if="!hideEditBtn"
                          :params="{ id: item.id }"
                          :permission="editPermission"
                          :disabled="disableEditBtn(item)"
                          :disabled-reason="disableEditBtnReason(item)"
                        />
                        <EDeleteButton
                          v-if="!isDeleteHidden(item)"
                          :id="item.id"
                          :confirm-title="deleteConfirmTitle"
                          :confirm-message="deleteConfirmMessage"
                          :permission="deletePermission"
                          :disabled="disableDeleteBtn(item)"
                          :disabled-reason="disableDeleteBtnReason(item)"
                          @confirm="handleDeleteRecord"
                        />
                        <EActionMenu v-if="extraActions.length" :items="extraActionItems(item)" />
                      </template>
                    </div>
                  </td>
                </tr>

                <tr v-if="detailComponent && isExpanded(item)" class="e-table__expansion-row">
                  <td :colspan="totalColumnCount">
                    <component :is="detailComponent" :record="item" />
                  </td>
                </tr>
              </template>
            </template>
          </tbody>
        </table>

        <ETableEmpty
          v-if="!loading && getRecords.length === 0"
          :show-empty-filter-text="showEmptyFilterText"
          :empty-filter-text="emptyFilterText"
          :empty-collection-text="emptyMessage"
          :icon="emptyIcon"
          :title="emptyTitle"
          :description="emptyDescription"
        >
          <template v-if="$slots.empty" #default>
            <slot name="empty" />
          </template>
        </ETableEmpty>
      </div>

      <template v-if="!loading && getRecords.length > 0" #footer>
        <div v-if="showTotalizador" class="e-table__totalizer">
          <span>{{ labelTotal }}</span>
          <strong>{{ currencyFormatter(valorTotal) }}</strong>
        </div>

        <div v-if="$slots.footer" class="e-table__custom-footer">
          <slot name="footer" />
        </div>

        <div v-if="paginator" class="e-table__paginator">
          <span class="e-table__paginator-summary">
            Exibindo {{ pageStart }}-{{ pageEnd }} de {{ totalRecords }} resultados
          </span>

          <div class="e-table__paginator-nav">
            <button type="button" aria-label="Primeira página" :disabled="currentPage === 1" @click="goToPage(1)">
              <EIcon icon="first_page" />
            </button>
            <button
              type="button"
              aria-label="Página anterior"
              :disabled="currentPage === 1"
              @click="goToPage(currentPage - 1)"
            >
              <EIcon icon="chevron_left" />
            </button>

            <button
              v-for="page in pageNumbers"
              :key="page"
              type="button"
              class="e-table__page-number"
              :class="{ 'e-table__page-number--active': page === currentPage }"
              :aria-label="`Página ${page}`"
              :aria-current="page === currentPage ? 'page' : undefined"
              @click="goToPage(page)"
            >
              {{ page }}
            </button>

            <button
              type="button"
              aria-label="Próxima página"
              :disabled="currentPage === totalPages"
              @click="goToPage(currentPage + 1)"
            >
              <EIcon icon="chevron_right" />
            </button>
            <button
              type="button"
              aria-label="Última página"
              :disabled="currentPage === totalPages"
              @click="goToPage(totalPages)"
            >
              <EIcon icon="last_page" />
            </button>
          </div>

          <div class="e-table__page-size">
            <label>Exibir</label>
            <ESelect
              id="e-table-page-size"
              v-model="pageSizeModel"
              :options="sizeOptions"
              option-label="value"
              option-value="value"
              :show-clear="false"
            />
            <label>registros</label>
          </div>
        </div>
      </template>
    </ECard>
  </div>
</template>

<style lang="scss" scoped>
.e-table {
  display: flex;
  flex-direction: column;
  gap: var(--e-space-4);
}

.e-table__export {
  display: flex;
  gap: var(--e-space-2);
}

.e-table__scroll {
  overflow-x: auto;
}

.e-table__table {
  width: 100%;
  border-collapse: collapse;

  th,
  td {
    padding: var(--e-space-3) var(--e-space-4);
    text-align: left;
    white-space: nowrap;
    font-size: var(--e-font-size-sm);
  }

  th.e-table__col-actions,
  td.e-table__col-actions {
    text-align: right;
  }

  thead th {
    font-weight: var(--e-font-weight-semibold);
    color: var(--e-color-text);
    text-transform: uppercase;
    font-size: var(--e-font-size-xs);
    letter-spacing: 0.02em;
    border-bottom: 1px solid var(--e-color-border);
  }

  tbody tr {
    border-bottom: 1px solid var(--e-color-border);

    &:nth-child(odd) {
      background: var(--e-color-surface-hover);
    }
  }

  tbody td {
    color: var(--e-color-text);
  }
}

.e-table__row--selected {
  background: var(--e-color-primary-subtle) !important;
}

.e-table__col-accessory {
  width: 1px;
}

.e-table__sort {
  display: inline-flex;
  align-items: center;
  gap: var(--e-space-1);
  border: none;
  background: transparent;
  padding: 0;
  font: inherit;
  color: inherit;
  text-transform: inherit;
  letter-spacing: inherit;
  cursor: pointer;

  &:focus-visible {
    outline: 2px solid var(--e-color-primary-border);
    outline-offset: 2px;
  }
}

.e-table__select-all,
.e-table__expand {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: none;
  background: transparent;
  padding: 0;
  cursor: pointer;
  color: var(--e-color-text-secondary);

  &:disabled {
    cursor: not-allowed;
    opacity: 0.5;
  }

  &:focus-visible {
    outline: 2px solid var(--e-color-primary-border);
    outline-offset: 2px;
  }
}

.e-table__drag-handle {
  cursor: grab;
  color: var(--e-color-text-secondary);
}

.e-table__col-actions {
  position: sticky;
  right: 0;
  background: var(--e-color-surface);
}

tbody tr:nth-child(odd) .e-table__col-actions {
  background: var(--e-color-surface-hover);
}

.e-table__actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;

  &--shadow {
    box-shadow: -8px 0 8px -8px rgb(0 0 0 / 15%);
  }
}

// ---- colunas fixas / alinhamento (opções `freeze`/`align` do header) ----
.e-table__col-frozen {
  position: sticky;
  z-index: 1;
  background: var(--e-color-surface);
  transition: box-shadow var(--e-transition-fast);
}

tbody tr:nth-child(odd) .e-table__col-frozen {
  background: var(--e-color-surface-hover);
}

tbody tr.e-table__row--selected .e-table__col-frozen {
  background: var(--e-color-primary-subtle);
}

.e-table__col-frozen--left.e-table__col-frozen--shadow {
  box-shadow: 8px 0 8px -8px rgb(0 0 0 / 15%);
}

.e-table__col-frozen--right.e-table__col-frozen--shadow {
  box-shadow: -8px 0 8px -8px rgb(0 0 0 / 15%);
}

.e-table__table .e-table__align--right {
  text-align: right;
}

.e-table__table .e-table__align--center {
  text-align: center;
}

.e-table__expansion-row td {
  background: var(--e-color-surface-hover);
  padding: var(--e-space-4) var(--e-space-6);
}

.e-table__totalizer {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: var(--e-space-2);
  font-size: var(--e-font-size-md);
  color: var(--e-color-text);
}

.e-table__paginator {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--e-space-4);
  flex-wrap: wrap;
  flex: 1 1 auto;
}

.e-table__paginator-nav {
  display: flex;
  align-items: center;
  gap: var(--e-space-1);

  button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    border: 1px solid transparent;
    border-radius: var(--e-radius-md);
    background: transparent;
    color: var(--e-color-text-secondary);
    cursor: pointer;

    &:hover:not(:disabled) {
      background: var(--e-color-surface-hover);
    }

    &:disabled {
      cursor: not-allowed;
      opacity: 0.4;
    }

    &:focus-visible {
      outline: 2px solid var(--e-color-primary-border);
      outline-offset: 2px;
    }
  }
}

.e-table__page-number {
  font-size: var(--e-font-size-sm);
  font-weight: var(--e-font-weight-medium);

  &--active {
    background: var(--e-color-primary-subtle);
    color: var(--e-color-primary);
    border-color: var(--e-color-primary-border) !important;
  }
}

.e-table__paginator-summary {
  font-size: var(--e-font-size-sm);
  color: var(--e-color-text-secondary);
}

.e-table__page-size {
  display: flex;
  align-items: center;
  gap: var(--e-space-2);
  font-size: var(--e-font-size-sm);
  color: var(--e-color-text-secondary);

  :deep(.e-select) {
    width: 88px;
  }
}
</style>
