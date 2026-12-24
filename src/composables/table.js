import { reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { isDate, isFunction } from 'lodash';
import { formatDate } from '../utils/formatDate';
import { apiErrorMessage } from '../utils/apiErrorMessage';
import { useToast } from './toast';

const PAGE_SIZE_OPTIONS = [{ value: 10 }, { value: 25 }, { value: 50 }, { value: 100 }];

// Um campo "vazio" pode ser string/number/boolean/Date (null/undefined/"")
// ou um range (`[Date, Date]`, ex. EInputDate com `range`) — nesse caso só
// conta como vazio se o array estiver vazio OU todo mundo dentro dele
// também estiver vazio (as duas pontas de um range em branco).
function isFilterFieldEmpty(value) {
  if (Array.isArray(value)) {
    return value.length === 0 || value.every((item) => item === null || item === undefined || item === '');
  }

  return value === null || value === undefined || value === '';
}

// Serializa o `value` de um campo de filtro pra guardar na query string —
// Date vira "YYYY-MM-DD" (mesmo formato que `setParams`/`coerceFilterValue`
// espera de volta), range (array) vira cada ponta serializada separada por
// vírgula (ex. "2024-01-01,2024-01-31").
function serializeFilterValue(value) {
  if (Array.isArray(value)) {
    return value.map((item) => (isDate(item) ? formatDate(item, 'YYYY-MM-DD') : item)).join(',');
  }

  return isDate(value) ? formatDate(value, 'YYYY-MM-DD') : value;
}

function parseDateParam(value) {
  if (!value) return null;

  const parsed = new Date(`${value}T00:00:00`);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

// A query string só guarda string — pra restaurar um filtro booleano/número/
// data com o tipo certo (e não uma string "true"/"5" que nunca bate em
// comparação estrita, ex. `ESelect`/`EBooleanSelect`), o campo do filtro
// precisa declarar seu `type` (ver `setParams` e o JSDoc de `useTable`).
function coerceFilterValue(rawValue, type) {
  switch (type) {
    case 'boolean':
      return rawValue === 'true';
    case 'number':
      return rawValue === '' ? null : Number(rawValue);
    case 'date':
      return parseDateParam(rawValue);
    case 'dateRange':
      return rawValue.split(',').map(parseDateParam);
    default:
      return rawValue;
  }
}

/**
 * useTable — estado e ações de uma coleção paginada/ordenável/filtrável,
 * consumido pelo `ETable`. Não sabe nada de UI (seleção de linhas, linhas
 * expandidas, drag de reordenação — isso fica no próprio `ETable.vue`), só
 * cuida de carregar/paginar/ordenar/filtrar via `service` (mesmo contrato do
 * `CrudService`: `loadCollection`/`deleteRecord`, mais `downloadExcel`/
 * `downloadPdf` opcionais se `enableCsv`/`enablePdf` forem usados).
 *
 * Quando `stateful` é `true`, página/ordenação/filtros são sincronizados
 * com a query string da rota atual (via `vue-router`), então recarregar a
 * página ou voltar por ela mantém o estado da busca.
 */
export function useTable(
  { filterBeforeLoad = false, loaded = null, onDeleteRecord: onDeleteRecordProp = null } = {},
  { service, stateful = true } = {},
) {
  const route = useRoute();
  const router = useRouter();
  const toast = useToast();

  const loading = ref(false);
  const loadingPdf = ref(false);
  const loadingExcel = ref(false);

  const filters = ref(null);
  const collection = ref([]);
  const filtered = ref(false);
  const totalRecords = ref(0);
  const showEmptyFilterText = ref(false);

  const options = reactive({
    sort: service?.pageSort || null,
    page: +(route.query.page || 0),
    size: +(route.query.size || service?.pageSize || 10),
  });

  function areFiltersEmpty(currentFilters) {
    if (!currentFilters || Object.keys(currentFilters).length === 0) return true;

    return Object.values(currentFilters).every((filter) => isFilterFieldEmpty(filter?.value));
  }

  // Regra padrão do EFilter/ETable: clicar em "Buscar" sem nenhum campo
  // preenchido não faz requisição nenhuma (`reason: "empty"`). Além disso,
  // qualquer campo do form do filtro marcado com `required: true` (ex.:
  // `ativo: { value: null, condition: FILTER_TYPE.EQUAL, required: true }`)
  // também bloqueia a busca enquanto estiver vazio, mesmo com outros campos
  // preenchidos (`reason: "required"`, com `missingRequired` listando as
  // chaves faltando).
  function validateFilters(currentFilters) {
    if (areFiltersEmpty(currentFilters)) {
      return { valid: false, reason: 'empty', missingRequired: [] };
    }

    const missingRequired = Object.entries(currentFilters || {})
      .filter(([, filter]) => filter?.required && isFilterFieldEmpty(filter?.value))
      .map(([field]) => field);

    return {
      valid: missingRequired.length === 0,
      reason: missingRequired.length > 0 ? 'required' : null,
      missingRequired,
    };
  }

  async function loadCollection() {
    if (loading.value) return;

    loading.value = true;

    try {
      const isFilterEmpty = areFiltersEmpty(filters.value);

      if (isFilterEmpty && filterBeforeLoad) {
        showEmptyFilterText.value = true;
        collection.value = [];
        totalRecords.value = 0;
        return collection.value;
      }

      showEmptyFilterText.value = false;

      const response = await service.loadCollection({
        page: options.page,
        filters: filters.value,
        sort: options.sort,
        size: options.size,
      });

      collection.value = response.content || [];
      totalRecords.value = response.totalElements || 0;

      if (stateful) {
        syncQueryParams(response);
      }

      if (isFunction(loaded)) {
        loaded(collection.value, filters.value);
      }

      return collection.value;
    } catch (error) {
      collection.value = [];
      totalRecords.value = 0;
      return [];
    } finally {
      loading.value = false;
    }
  }

  function syncQueryParams(response) {
    options.page = response?.pageable?.pageNumber ?? options.page;
    options.size = response?.size ?? options.size;

    const query = {
      page: options.page,
      size: options.size,
    };

    if (options.sort) {
      const field = Array.isArray(options.sort.field) ? options.sort.field[0] : options.sort.field;
      query.sort = encodeURIComponent(`${field}=${options.sort.type}`);
    }

    if (filters.value) {
      const search = Object.entries(filters.value)
        .filter(([, filter]) => !isFilterFieldEmpty(filter?.value))
        .map(([field, filter]) => `${field}=${serializeFilterValue(filter.value)}`);

      if (search.length > 0) {
        query.search = encodeURIComponent(search.join(' and '));
      }
    }

    router.replace({ query });
  }

  // Restaura os filtros da query string (F5, ou voltar pra tela por trás).
  // A query string só tem string — cada campo do form do filtro pode
  // declarar `type: 'boolean' | 'number' | 'date' | 'dateRange'` (ver
  // `coerceFilterValue` acima) pra restaurar com o tipo certo; sem `type`,
  // o valor volta como string mesmo (padrão de sempre, serve pra texto).
  function setParams(filterValue) {
    if (filterValue) filters.value = filterValue;

    const { sort, search } = route.query;

    if (sort) {
      const [field, type] = decodeURIComponent(sort).split('=');
      options.sort = { field: [field], type };
    }

    if (search && filters.value) {
      decodeURIComponent(search)
        .split(' and ')
        .forEach((entry) => {
          const [field, rawValue] = entry.split('=');
          const filter = filters.value[field];
          if (filter) filter.value = coerceFilterValue(rawValue, filter.type);
        });
    }
  }

  function setLoading(value) {
    loading.value = value;
  }

  async function onPage({ page, rows }) {
    options.page = page;
    if (rows) options.size = rows;

    return loadCollection();
  }

  async function onSort({ sortField, sortOrder }) {
    options.page = 0;
    options.sort = {
      field: [sortField],
      type: sortOrder === 1 ? 'asc' : 'desc',
    };

    return loadCollection();
  }

  async function onFilter(filterValue, searched, { clearSort = false } = {}) {
    options.page = 0;
    filtered.value = searched;
    filters.value = filterValue;

    if (clearSort) {
      options.sort = service?.pageSort || null;
    }

    return loadCollection();
  }

  async function onDeleteRecord(id) {
    loading.value = true;

    try {
      if (isFunction(onDeleteRecordProp)) {
        await onDeleteRecordProp(id);
      } else {
        await service.deleteRecord(id);
      }
    } catch (error) {
      toast.error(apiErrorMessage(error, 'Não foi possível excluir o registro.'));
      return;
    } finally {
      loading.value = false;
    }

    toast.success('Registro excluído com sucesso.');

    const results = await loadCollection();

    if (results && results.length === 0 && options.page > 0) {
      options.page -= 1;
      await loadCollection();
    }
  }

  async function downloadExcel(filename) {
    try {
      loadingExcel.value = true;
      await service.downloadExcel(filters.value, filename);
    } finally {
      loadingExcel.value = false;
    }
  }

  async function downloadPdf(filename) {
    try {
      loadingPdf.value = true;
      await service.downloadPdf(filters.value, filename);
    } finally {
      loadingPdf.value = false;
    }
  }

  return {
    filtered,
    totalRecords,
    options,
    filters,
    collection,
    loading,
    loadingExcel,
    loadingPdf,
    showEmptyFilterText,
    sizeOptions: PAGE_SIZE_OPTIONS,
    loadCollection,
    onPage,
    onSort,
    onFilter,
    onDeleteRecord,
    setParams,
    setLoading,
    validateFilters,
    downloadExcel,
    downloadPdf,
  };
}
