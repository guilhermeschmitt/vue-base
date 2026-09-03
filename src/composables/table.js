import { filter, isDate, isFunction, size } from "lodash";
import { reactive } from "vue";
import { useRoute, useRouter } from "vue-router";

export function useTable(props, emit, { service, stateful } = {}) {
  const route = useRoute();
  const router = useRouter();

  const loading = ref(false);
  const loadingPdf = ref(false);
  const loadingExcel = ref(false);

  const filters = ref(null);
  const collection = ref([]);
  const filtered = ref(false);
  const totalRecords = ref(null);
  const showEmptyFilterText = ref(false);

  const options = reactive({
    sort: service?.pageSort || null,
    page: +(route.query.page || 0),
    size: +(route.query.pageSize || service.pageSize || 10),
  });

  const sizeOptions = [
    { value: 10 },
    { value: 25 },
    { value: 50 },
    { value: 100 },
  ];

  function areFiltersEmpty(filters) {
    if (!filters || Object.keys(filters).length === 0) return true;

    return Object.values(filters).every(({ value }) => !value);
  }

  async function loadCollection() {
    let { page, sort, size } = options;

    if (loading.value) return;

    loading.value = true;

    try {
      const isFilterEmpty = areFiltersEmpty(filters.value);

      if (isFilterEmpty && props.filterBeforeLoad) {
        showEmptyFilterText.value = true;
        collection.value = [];
        return;
      }

      showEmptyFilterText.value = false;

      const response = await service.loadCollection({
        page,
        filters: filters.value,
        sort,
        size,
        recoveryFilters: true,
        ignoreErrors: service.ignoreErrors,
      });

      collection.value = response.content || [];
      totalRecords.value = response.totalElements;

      if (stateful) {
        updateQueryParams(response);
      }

      if (props.loaded) {
        props.loaded(collection.value, filters.value);
      }

      return Promise.resolve(collection);
    } catch (error) {
      collection.value = [];
    } finally {
      loading.value = false;
    }
  }

  function updateQueryParams(response) {
    options.page = response?.pageable?.pageNumber || options.page;
    options.size = response?.size || options.size;

    const query = {
      page: options.page,
      size: options.size,
    };

    if (options.sort) {
      const field =
        typeof options.sort.field === "string"
          ? options.sort.field
          : options.sort.field[0];
      const sort = `${field}=${options.sort.type}`;
      query["sort"] = encodeURIComponent(sort);
    }

    if (filters.value) {
      const search = [];

      Object.entries(filters.value).forEach(([el, { value }]) => {
        if (value)
          search.push(
            `${el}=${isDate(value) ? formatDate(value, "YYYY-MM-DD") : value}`,
          );
      });

      query["search"] = encodeURIComponent(search.join(" and "));
    }

    router.replace({
      ...route,
      query,
    });
  }

  async function setParams(filterValue) {
    const { sort, search } = route.query;

    if (sort) {
      const sortDecoded = decodeURIComponent(sort);
      const sortArray = sortDecoded.split("=");

      options.sort = {
        field: [sortArray[0]],
        type: sortArray[1],
      };
    }

    if (filterValue) filters.value = filterValue;

    if (search) {
      const searchDecoded = decodeURIComponent(search);
      const searchArray = searchDecoded.split(" and ");

      searchArray.forEach((el) => {
        const [filterElement, value] = el.split("=");

        if (filter.value[filterElement])
          filters.value[filterElement].value = value;
      });
    }
  }

  function setLoading(bool) {
    loading.value = bool;
  }

  async function onPage({ rows, page }) {
    options.page = page;
    options.size = rows;

    loadCollection();
  }

  async function onSort({ sortField, sortOrder }) {
    options.sort = {
      field: [sortField],
      type: sortOrder === 1 ? "asc" : "desc",
    };

    loadCollection();
  }

  async function onFilter(filterValue, searched, { clearSort = false } = {}) {
    options.page = 0;
    filtered.value = searched;
    filters.value = filterValue;

    if (clearSort) {
      options.sort = service?.pageSize || null;
    }

    loadCollection();
  }

  async function onDeleteRecord(id) {
    loading.value = true;

    try {
      if (isFunction(props.onDeleteRecord)) {
        await props.onDeleteRecord(id);
      } else {
        await service.deleteRecord(id);
      }
    } finally {
      loading.value = false;
    }

    const results = await loadCollection();

    if (results && results.length === 0 && options.page > 0) {
      options.page = options.page - 1;
      loadCollection();
    }
  }

  async function downloadExcel(nomeRelatorio) {
    try {
      loadingExcel.value = true;
      await service.downloadExcel(filters.value, nomeRelatorio);
    } finally {
      loadingExcel.value = false;
    }
  }

  async function downloadPdf(nomeRelatorio) {
    try {
      loadingPdf.value = true;
      await service.downloadPdf(filters.value, nomeRelatorio);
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
    sizeOptions,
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
