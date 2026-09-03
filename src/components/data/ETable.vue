<script setup>
import { computed, onMounted, watch } from "vue";
import { useRoute } from "vue-router";
import EHeader from "../misc/EHeader.vue";
import ECard from "../panel/ECard.vue";
import ESubHeader from "../misc/ESubHeader.vue";
import EButton from "../button/EButton.vue";
import EIcon from "../icon/EIcon.vue";
import ESelect from "../form/ESelect.vue";

const props = defineProps({
  tableHeaders: {
    type: Array,
    required: true,
    default: () => [],
  },
  hideActions: {
    type: Boolean,
    default: false,
  },
  hideDeleteBtn: {
    type: Boolean,
    default: false,
  },
  hideEditBtn: {
    type: Boolean,
    default: false,
  },
  hideViewBtn: {
    type: Boolean,
    default: false,
  },
  viewPermission: {
    type: [String, Array],
    required: false,
    default: "",
  },
  editPermission: {
    type: [String, Array],
    required: false,
    default: "",
  },
  deletePermission: {
    type: [String, Array],
    required: false,
    default: "",
  },
  allowSelect: {
    type: Boolean,
    default: false,
  },
  sellectionMode: {
    type: String,
    default: "multiple",
  },
  showEmptyMessage: {
    type: Boolean,
    default: false,
  },
  emptyMessage: {
    type: String,
    default: "Nenhum registro encontrado.",
  },
  service: {
    type: Object,
    default: () => {},
  },
  stateful: {
    type: Boolean,
    default: true,
  },
  clearSortOnClearFilters: {
    type: Boolean,
    default: false,
  },
  detailComponent: {
    type: Object,
    default: null,
  },
  loadOnInit: {
    type: Boolean,
    default: true,
  },
  renderResultTextHeader: {
    type: Boolean,
    default: true,
  },
  resultText: {
    type: String,
    default: "Resultados",
  },
  hideTable: {
    type: Boolean,
    default: false,
  },
  borderRadius: {
    type: String,
    default: "all",
    validator: function (value) {
      return ["all", "top", "bottom"].indexOf(value) !== -1;
    },
  },
  cardBodyStyle: {
    type: String,
    default: null,
  },
  cardTransparent: {
    type: Boolean,
    default: false,
  },
  filterComponent: {
    type: [String, Object],
    default: null,
  },
  hideFilter: {
    type: Boolean,
    default: false,
  },
  filterExpanded: {
    type: Boolean,
    default: false,
  },
  searchButtonCaption: {
    type: String,
    default: "Buscar",
  },
  clearButtonCaption: {
    type: String,
    default: "Limpar",
  },
  emptyFilterText: {
    type: String,
    default:
      "Parar exibir os registros, realize a busca utilizando os filtros acima.",
  },
  filterBeforeLoad: {
    type: Boolean,
    default: false,
  },
  paginator: {
    type: Boolean,
    default: true,
  },
  onDeleteRecord: {
    type: Function,
    default: null,
  },
  header: {
    type: Object,
    default: null,
  },
  allowSelect: {
    type: Boolean,
    default: false,
  },
  legenda: {
    type: Array,
    default: () => [],
  },
  items: {
    type: Array,
    default: () => [],
  },
  disableSelection: {
    type: Function,
    default: () => false,
  },
  loaded: {
    type: Function,
    default: null,
  },
  showTotalizador: {
    type: Boolean,
    default: false,
  },
  labelTotal: {
    type: String,
    default: "Valor total",
  },
  valorTotal: {
    type: Number,
    default: null,
  },
  selectAll: {
    type: Boolean,
    default: true,
  },
  rowReorder: {
    type: Boolean,
    default: false,
  },
  enablePdf: {
    type: Boolean,
    default: false,
  },
  enableCsv: {
    type: Boolean,
    default: false,
  },
  renderIfEmpty: {
    type: Boolean,
    default: false,
  },
  disableViewBtn: {
    type: Function,
    default: () => false,
  },
  disableEditBtn: {
    type: Function,
    default: () => false,
  },
  disableDeleteBtn: {
    type: Function,
    default: () => false,
  },
  disableViewBtnReason: {
    type: Function,
    default: () => null,
  },
  disableEditBtnReason: {
    type: Function,
    default: () => null,
  },
  disableDeleteBtnReason: {
    type: Function,
    default: () => null,
  },
});

const route = useRoute();
const { hasPermission } = usePermission();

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
  onSort,
  onPage,
  onFilter,
  onDeleteRecord,
  setParams,
  setLoading,
  downloadExcel,
  downloadPDF,
} = useTable(
  {
    loaded: props.loaded,
    filterBeforeLoad: props.filterBeforeLoad,
    onDeleteRecord: props.onDeleteRecord,
  },
  null,
  {
    service: props.service,
    stateful: props.stateful,
  },
);

const emit = defineEmits(["selection-change", "pdf", "csv", "row-reorder"]);

const expandedRows = ref();
const tableRef = ref({});
const selectedItems = ref([]);
const filterComponentRef = ref();
const showScrollShadow = ref(true);

onMounted(async () => {
  const filter = filterRef?.value?.form || {};

  if (props.stateful) {
    await setParams(filter);
  }

  setScrollFunction();

  if (props.loadOnInit) {
    await loadCollection();
  }
});

watch(selectedItems, function (val) {
  emit("selection-change", val);
});

const tableScrollable = computed(() => {
  const tableElement = getTableElement();

  if (!tableElement) {
    return;
  }

  tableElement["scrollLeft"] = 1;
  const response = !!tableElement["scrollLeft"];
  tableElement["scrollLeft"] = 0;

  return response;
});

const headers = computed(() => {
  if (props.hideActions) {
    return props.tableHeaders;
  }

  return [
    ...props.tableHeaders,
    {
      label: "Ações",
      field: "acoes",
      frozen: true,
      sortable: false,
      alignFrozen: "right",
    },
  ];
});

const pageStart = computed(() => {
  if (totalRecords.value === 0) {
    return 0;
  }

  return options.page * (tableRef.value?.rows ?? options.size) + 1;
});

const pageEnd = computed(() => {
  const end = pageStart.value + (tableRef.value?.rows ?? options.size) - 1;
  return end > totalRecords.value ? totalRecords.value : end;
});

const computedClass = computed(() => {
  const classes = [];

  switch (props.borderRadius) {
    case "all":
      break;
    case "top":
      classes.push("top-radius");
      break;
    case "bottom":
      classes.push("bottom-radius");
      break;
    default:
      break;
  }

  if (!props.selectAll) {
    classes.push("hide-select-all");
  }

  if (!props.renderResultTextHeader) {
    classes.push("table-headless");
  }

  return classes;
});

const filterRef = computed(() => filterComponentRef?.value);

const sortElement = computed(() => {
  if (options.sort) {
    return {
      field: options.sort.field[0],
      type: options.sort.type === "asc" ? 1 : -1,
    };
  }

  return {};
});

const routeName = computed(() => route.name.replace(".list", ""));

const getRecords = computed(() => {
  if (props.items.length > 0) {
    return props.items;
  }

  return collection.value;
});

function rowClass(rowData) {
  return {
    "disabled-checkbox": props.disableSelection(rowData),
  };
}

function updateSelection(data) {
  selectedItems.value = data.filter((el) => !props.disableSelection(el));
}

function getTooltip(permission) {
  return tooltipPermission(permission);
}

function clearFilters() {
  try {
    const filter = filterRef?.value.form;
    onFilter(filter, false, { clearSort: props.clearSortOnClearFilters });
  } catch (error) {
    console.error(error);
  }
}

function handleClickFilter() {
  const filter = filterRef?.value.form;
  onFilter(filter, true);
}

function sortIcon(sortField) {
  if (options?.sort?.field[0] !== sortField) {
    return "swap_vert";
  }

  return options?.sort?.type === "asc" ? "expand_more" : "expand_less";
}

function getTableElement() {
  const componentChildren = tableRef?.value?.$el?.children || [];
  const arrayComponentChildren = Array.from(componentChildren);
  return arrayComponentChildren.find((el) =>
    el.classList.contains("p-datatable-wrapper"),
  );
}

function setScrollFunction() {
  const tableElement = getTableElement();

  if (!tableElement) {
    showScrollShadow.value = false;
    return;
  }

  tableElement.addEventListener("scroll", handleScroll);
}

function handleScroll({ target }) {
  if (
    target.offsetWidth + target.scrollLeft >= target.scrollWidth - 10 &&
    showScrollShadow.value
  ) {
    showScrollShadow.value = false;
  } else if (
    target.offsetWidth + target.scrollLeft < target.scrollWidth - 10 &&
    !showScrollShadow.value
  ) {
    showScrollShadow.value = true;
  }
}

function handleSort(event) {
  if (!props.items) {
    onSort(event);
    return;
  }
}

function handleRowReorder(event) {
  emit("row-reorder", event);
}

function handlePage(event) {
  onPage(event);
}

function resolveField(item, fieldPath) {
  if (!item || !fieldPath) return null;

  const value = fieldPath
    .split(".")
    .reduce((acc, key) => acc && acc[key], item);

  return value;
}

defineExpose({
  filtered,
  filterRef,
  totalRecords,
  selectedItems,
  loadCollection,
  downloadExcel,
  downloadPDF,
  loading,
  collection,
  setLoading,
  options,
});
</script>

<template>
  <div class="e-table">
    <EHeader
      v-if="header"
      :title="header.title"
      :create-route="header.createRoute"
      :button-label="header.buttonLabel"
      :on-button-click="header.onButtonClick"
      :with-back-link="header.withBackLink"
      :create-permission="header.createPermission"
      :section="header.section"
      :params="header.params"
      :go-back="header.goBack"
      :prependIcon="header.prependIcon"
    >
      <template v-if="header.subTitle" #subtitle>
        <span v-html="header.subTitle" />
      </template>
    </EHeader>

    <EFilter
      v-if="!hideFilter && filterComponent"
      :expanded="filterExpanded"
      :search-button-caption="searchButtonCaption"
      :clear-button-caption="clearButtonCaption"
      :filter="filterRef"
      @clear-filters="clearFilters"
      @on-click-search="handleClickFilter"
    >
      <component :is="filterComponent" ref="filterComponentRef" />
    </EFilter>

    <ECard
      v-if="!hideTable || getRecords.length > 0 || loading"
      :class="computedClass"
      :body-style="cardBodyStyle"
      :transparent="cardTransparent"
    >
      <PDataTable
        ref="tableRef"
        v-model:expanded-rows="expandedRows"
        v-model:selection="selectedItems"
        scrollable
        striped-rows
        :sort-field="sortElement.field"
        :sort-order="sortElement.type"
        :paginator="paginator && totalRecords > 0 && !loading"
        :value="loading ? new Array(options.size) : getRecords"
        :first="options.page * options.size"
        :rows="options.size"
        :total-records="totalRecords"
        :row-class="rowClass"
        paginator-template="FirstPageLink PrevPageLink PageLinks NextPageLink LastPageLink"
        @sort="handleSort($event)"
        @page="handlePage($event)"
        @row-reorder="handleRowReorder($event)"
        @update:selection="updateSelection"
      >
        <template #header>
          <ESubHeader
            v-if="renderResultTextHeader"
            :title="resultText"
            render-action
          >
            <template #action v-if="collection.length > 0 && !loading">
              <div
                v-if="
                  props.legenda?.length > 0 &&
                  (getRecords?.length > 0 || renderIfEmpty)
                "
              >
                <ELegenda :legenda="legenda" />
              </div>
              <div
                v-if="
                  (props.enableCsv || props.enablePdf) &&
                  (getRecords?.length > 0 || renderIfEmpty)
                "
                class="e-table__buttons-download"
              >
                <EButton
                  v-if="props.enableCsv"
                  v-tooltip.top="'Exportar excel (.xls)'"
                  :disabled="loadingExcel || loadingPdf"
                  :loading="loadingExcel"
                  icon="xls"
                  @click="emit('csv')"
                />
                <EButton
                  v-if="props.enablePdf"
                  v-tooltip.top="'Exportar pdf (.xls)'"
                  :disabled="loadingExcel || loadingPdf"
                  :loading="loadingPdf"
                  icon="download"
                  @click="emit('pdf')"
                />
              </div>
            </template>
          </ESubHeader>

          <div
            v-if="
              ($slots['left-actions-results'] ||
                $slots['right-actions-results']) &&
              (getRecords?.length > 0 || renderIfEmpty)
            "
            class="d-flex justify-content-between pt-3"
          >
            <slot name="left-actions-results" />
            <span class="ms-auto">
              <slot name="right-actions-results" />
            </span>
          </div>
        </template>

        <template v-if="showEmptyMessage && !loading" #empty>
          <ETableEmpty
            :empty-filter-text="emptyFilterText"
            :show-empty-filter-text="showEmptyFilterText"
            :empty-collection-text="emptyMessage"
          />
        </template>

        <PColumn v-if="detailComponent" expander />

        <PColumn
          v-if="allowSelect && getRecords?.length > 0"
          :selection-mode="selectionMode"
          class="select-column"
        />

        <PColumn
          v-if="rowReorder && getRecords?.length > 0"
          row-reorder
          header-style="width: 3rem"
          body-style="width: 3rem"
          :reorderable-column="false"
        />

        <PColumn
          v-for="header of header"
          :key="`${header.field}-${header.label}`"
          :field="header.field"
          :header="$slots[`header-${header.field}`] ? '' : header.label"
          :frozen="header.frozen"
          :sortable="
            !loading && (header.sortable !== false || !!header.sortField)
          "
          :sort-field="header.sortField ?? header.field"
          :hidden="!getRecords.length && !loading"
          :align-frozen="header.alignFrozen"
          :header-class="header.classTh"
          :body-class="header.classTd"
        >
          <template v-if="$slots[`header-${header.field}`]" #header>
            <slot :name="`header-${header.field}`" :header="header" />
          </template>

          <template #sorticon>
            <EIcon :icon="sortIcon(header.sortField ?? header.field)" />
          </template>

          <template #body="slotProps">
            <template v-if="loading">
              <PSkeleton />
            </template>

            <template v-else-if="header.field === 'acoes'">
              <div
                :class="[
                  'e-table__actions',
                  { shadowScroll: tableScrollable && showScrollShadow },
                ]"
              >
                <slot
                  v-if="$slots[header.field]"
                  :name="header.field"
                  :item="slotProps.data"
                  :index="slotProps.index"
                />
                <template v-else>
                  <EViewButton
                    v-if="!hideViewBtn"
                    v-tooltip.top="getTooltip(viewPermission)"
                    :disabled="
                      disableViewBtn(slotProps.data) ||
                      !hasPermission(viewPermission)
                    "
                    :to="`${routeName}.view`"
                    :params="{ id: slotProps.data.id }"
                  />
                  <!-- v-tooltip.top="getTooltip(editPermission)" -->
                  <EEditButton
                    v-if="!hideEditBtn"
                    v-tooltip.top="
                      disableEditBtn(slotProps.data)
                        ? disableEditBtnReason(slotProps.data)
                        : getTooltip(editPermission)
                    "
                    :disabled="
                      disableEditBtn(slotProps.data) ||
                      !hasPermission(editPermission)
                    "
                    :to="`${routeName}.edit`"
                    :params="{ id: slotProps.data.id }"
                  />
                  <EDeleteButton
                    v-if="!hideDeleteBtn"
                    v-tooltip.top="
                      disableDeleteBtn(slotProps.data)
                        ? disableDeleteBtnReason(slotProps.data)
                        : getTooltip(deletePermission)
                    "
                    :disabled="
                      disableDeleteBtn(slotProps.data) ||
                      !hasPermission(deletePermission)
                    "
                    :params="{ id: slotProps.data.id }"
                    @confirm="onDeleteRecord"
                  />
                </template>
              </div>
            </template>

            <slot
              v-else-if="$slots[header.field]"
              :name="header.field"
              :item="slotProps.data"
              :index="slotProps.index"
            />

            <template
              v-else-if="
                header.field === 'ativo' ||
                (header.type && header.type === 'boolean')
              "
            >
              <EStatus :value="slotProps.data[header.field]" />
            </template>

            <template v-else>
              {{ resolveField(slotProps.data, header.field) }}
            </template>
          </template>
        </PColumn>

        <template #expansion="slotProps">
          <component :is="detailComponent" :record="slotProps" />
        </template>

        <template #paginatorstart>
          <span>
            Exibindo {{ pageStart }}-{{ pageEnd }} de
            {{ totalRecords }} resultados
          </span>
        </template>

        <template #paginatorend>
          <div class="size-options">
            <label> Exibir </label>
            <ESelect
              id="page-size"
              v-model="options.size"
              :options="sizeOptions"
              option-label="value"
              option-value="value"
              :show-clear="false"
              @change="({ value }) => handlePage({ rows: value, page: 0 })"
            />
            <label> Registros </label>
          </div>
        </template>
      </PDataTable>

      <div v-if="collection.length > 0 && showTotalizador" class="totalizador">
        <div>
          <span>
            {{ labelTotal }}
          </span>
          <span class="valor">
            {{ currencyFormatter(valorTotal) }}
          </span>
        </div>
      </div>

      <div
        v-if="collection.length > 0 && $slots['footer']"
        class="table-footer"
      >
        <slot name="footer" />
      </div>
    </ECard>
  </div>
</template>

<style lang="scss"></style>
