import { reactive, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { isDate, isFunction } from "lodash";
import { formatDate } from "../utils/formatDate";

const PAGE_SIZE_OPTIONS = [{ value: 10 }, { value: 25 }, { value: 50 }, { value: 100 }];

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
export function useTable({ filterBeforeLoad = false, loaded = null, onDeleteRecord: onDeleteRecordProp = null } = {}, { service, stateful = true } = {}) {
  const route = useRoute();
  const router = useRouter();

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

    return Object.values(currentFilters).every(({ value } = {}) => !value);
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
        .filter(([, filterValue]) => filterValue?.value)
        .map(([field, filterValue]) => `${field}=${isDate(filterValue.value) ? formatDate(filterValue.value, "YYYY-MM-DD") : filterValue.value}`);

      if (search.length > 0) {
        query.search = encodeURIComponent(search.join(" and "));
      }
    }

    router.replace({ query });
  }

  function setParams(filterValue) {
    if (filterValue) filters.value = filterValue;

    const { sort, search } = route.query;

    if (sort) {
      const [field, type] = decodeURIComponent(sort).split("=");
      options.sort = { field: [field], type };
    }

    if (search && filters.value) {
      decodeURIComponent(search)
        .split(" and ")
        .forEach((entry) => {
          const [field, value] = entry.split("=");
          if (filters.value[field]) filters.value[field].value = value;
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
      type: sortOrder === 1 ? "asc" : "desc",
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
    } finally {
      loading.value = false;
    }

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
    downloadExcel,
    downloadPdf,
  };
}
