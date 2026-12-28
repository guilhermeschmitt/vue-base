<script setup>
import { computed, ref, shallowRef, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { apiErrorMessage } from '../../utils/apiErrorMessage';
import { useModal } from '../../composables/modal';
import { usePermission } from '../../composables/permission';
import { useToast } from '../../composables/toast';
import ECard from '../../components/panel/ECard.vue';
import EEmptyState from '../../components/panel/EEmptyState.vue';
import EButton from '../../components/button/EButton.vue';
import ECallout from '../../components/panel/ECallout.vue';
import EIcon from '../../components/icon/EIcon.vue';
import ESelect from '../../components/form/ESelect.vue';
import EInputDate from '../../components/form/EInputDate.vue';
import EDashboardGrid from '../../components/data/EDashboardGrid.vue';
import EActionMenu from '../../components/overlay/EActionMenu.vue';
import DashboardBlock from './DashboardBlock.vue';
import DashboardNameModal from './DashboardNameModal.vue';
import DashboardAddModal from './DashboardAddModal.vue';
import ReportShareModal from './ReportShareModal.vue';
import { visibilityText } from './reportScreen';
import {
  BLOCK_WIDTHS,
  MAX_BLOCKS,
  PERIOD_CHOICES,
  dashboardBody,
  dashboardOptions,
  initialDashboard,
  moveItem,
  newBlock,
  periodOverride,
} from './dashboardScreen';

/**
 * Aba "Dashboards" de um produto (rotas `<módulo>.reports.dashboards` e `.dashboard`): escolhe, cria, renomeia e
 * exclui e compartilha dashboards, põe relatórios nela, muda a largura e a ordem dos blocos e troca o período de todos. Cada mudança é gravada na hora, em ordem.
 */
const props = defineProps({
  /** Montado pelo `reportRoutes`: `{ service, dashboardService, names, permissions }`. */
  config: {
    type: Object,
    required: true,
  },
});

const { names, permissions } = props.config;
const route = useRoute();
const router = useRouter();
const toast = useToast();
const modal = useModal();
const { hasPermission } = usePermission();
const reportService = new props.config.service();
const service = new props.config.dashboardService();

const list = shallowRef(null);
const catalog = shallowRef(null);
const dashboard = ref(null);
const loading = ref(true);
const loadError = ref('');
const notFound = ref(false);
const naming = ref({ visible: false, create: true });
const adding = ref(false);
const sharing = ref(false);
// Período escolhido no topo: só vale para quem está vendo, e não é gravado.
const periodChoice = ref('OWN');
const customPeriod = ref([]);
let request = 0;
let nextKey = 0;
let saving = Promise.resolve();

const options = computed(() => dashboardOptions(list.value));
const canCreate = computed(() => hasPermission(permissions.CREATE));
const editable = computed(() => !!dashboard.value?.canEdit && hasPermission(permissions.UPDATE));
const canDelete = computed(() => !!dashboard.value?.canDelete && hasPermission(permissions.DELETE));
const full = computed(() => (dashboard.value?.blocks.length ?? 0) >= MAX_BLOCKS);
const period = computed(() => periodOverride(periodChoice.value, customPeriod.value, new Date()));

const keyed = (loaded) => ({ ...loaded, blocks: loaded.blocks.map((block) => ({ ...block, key: ++nextKey })) });

const open = (id) => router.push({ name: names.dashboard, params: { dashboardId: id } });

async function loadList() {
  list.value = await service.getDashboards();
}

async function load() {
  const wanted = route.params.dashboardId;
  // A rota acabou de ganhar o id do que já está na tela: não abre outro pedido (nem invalida o que está acabando).
  if (wanted && String(dashboard.value?.id) === wanted) return;
  const id = ++request;
  loading.value = true;
  loadError.value = '';
  notFound.value = false;
  dashboard.value = null;
  try {
    [catalog.value] = await Promise.all([catalog.value ?? reportService.getCatalog(), loadList()]);
    if (id !== request) return;
    const target = wanted ?? initialDashboard(list.value)?.id;
    if (!target) return;
    const loaded = await service.getDashboard(target);
    if (id !== request) return;
    dashboard.value = keyed(loaded);
    if (!wanted) await router.replace({ name: names.dashboard, params: { dashboardId: target } });
  } catch (error) {
    if (id !== request) return;
    if (error?.response?.status === 404) notFound.value = true;
    else loadError.value = apiErrorMessage(error, 'Could not load the dashboards. Try again.');
  } finally {
    if (id === request) loading.value = false;
  }
}

watch(
  () => [route.name, route.params.dashboardId],
  () => {
    if ([names.dashboards, names.dashboard].includes(route.name)) load();
  },
  { immediate: true },
);

/** O que a gravação devolve entra na tela sem recriar os blocos (eles não executam de novo). */
function applySaved(saved) {
  Object.assign(dashboard.value, saved, { blocks: dashboard.value.blocks });
}

/** Grava a dashboard como está na tela. Uma gravação de cada vez; falhando, recarrega o que ficou no servidor. */
function persist() {
  const id = dashboard.value.id;
  const body = dashboardBody(dashboard.value);
  saving = saving.then(async () => {
    try {
      const saved = await service.updateDashboard(id, body);
      if (dashboard.value?.id === id) applySaved(saved);
      await loadList();
    } catch (error) {
      toast.error(apiErrorMessage(error, 'Could not save the dashboard. Try again.'), 'Not saved');
      dashboard.value = null;
      await load();
    }
  });
  return saving;
}

// Rejeita para o modal mostrar a mensagem.
async function submitName(name) {
  if (naming.value.create) {
    const created = await service.createDashboard({ name, blocks: [] });
    await open(created.id);
    return;
  }
  await saving;
  applySaved(await service.updateDashboard(dashboard.value.id, dashboardBody(dashboard.value, { name })));
  await loadList();
}

function addReport(report) {
  dashboard.value.blocks.push(newBlock(report, ++nextKey));
  persist();
}

function removeBlock(index) {
  dashboard.value.blocks.splice(index, 1);
  persist();
}

function reorder(blocks) {
  dashboard.value.blocks = blocks;
  persist();
}

function resize(index, width) {
  dashboard.value.blocks[index].width = width;
  persist();
}

function blockActions(index) {
  if (!editable.value) return [];
  const blocks = dashboard.value.blocks;
  return [
    {
      label: 'Move earlier',
      icon: 'arrow_upward',
      disabled: index === 0,
      onClick: () => reorder(moveItem(blocks, index, -1)),
    },
    {
      label: 'Move later',
      icon: 'arrow_downward',
      disabled: index === blocks.length - 1,
      onClick: () => reorder(moveItem(blocks, index, 1)),
    },
    { divider: true },
    ...BLOCK_WIDTHS.map((width) => ({
      label: width.label,
      icon: blocks[index].width === width.value ? 'check' : width.icon,
      onClick: () => resize(index, width.value),
    })),
    { divider: true },
    { label: 'Remove', icon: 'delete', danger: true, onClick: () => removeBlock(index) },
  ];
}

/** Grava quem vê; o que a pessoa não pode, o modal mostra. */
async function share(access) {
  await saving;
  const saved = await service.updateDashboard(dashboard.value.id, dashboardBody(dashboard.value, access));
  await loadList();
  return saved;
}

function shared(saved) {
  applySaved(saved);
  if (saved.restrictedReports.length) {
    toast.warn(`Some people can't see: ${saved.restrictedReports.join(', ')}.`, 'Reports stay private');
  }
}

async function toggleDefault() {
  const { id, isDefault } = dashboard.value;
  try {
    await service.setDefault(id, !isDefault);
    dashboard.value.isDefault = !isDefault;
    await loadList();
  } catch (error) {
    toast.error(apiErrorMessage(error, 'Could not change the default dashboard. Try again.'), 'Not saved');
  }
}

function remove() {
  const { id, name } = dashboard.value;
  modal.onDelete({
    title: 'Delete dashboard',
    message: `Delete "${name}"? The reports in it stay. Whoever it is shared with loses it too.`,
    confirmButtonLabel: 'Delete',
    cancelButtonLabel: 'Keep',
    onConfirm: async () => {
      try {
        await saving;
        await service.deleteDashboard(id);
      } catch (error) {
        toast.error(apiErrorMessage(error, 'Could not delete the dashboard. Try again.'), 'Not deleted');
        return;
      }
      toast.success(`"${name}" was deleted.`, 'Dashboard deleted');
      dashboard.value = null;
      if (route.name === names.dashboards) await load();
      else await router.push({ name: names.dashboards });
    },
  });
}

const menu = computed(() => {
  if (!dashboard.value) return [];
  const items = [];
  if (editable.value) {
    items.push({
      label: 'Rename',
      icon: 'edit',
      onClick: () => (naming.value = { visible: true, create: false }),
    });
  }
  if (editable.value) {
    items.push({ label: 'Share', icon: 'share', onClick: () => (sharing.value = true) });
  }
  items.push({
    label: dashboard.value.isDefault ? 'Remove as default' : 'Make default',
    icon: 'star',
    onClick: toggleDefault,
  });
  if (canDelete.value) items.push({ label: 'Delete', icon: 'delete', danger: true, onClick: remove });
  return items;
});
</script>

<template>
  <div class="dashboards">
    <ECard v-if="loadError">
      <EEmptyState icon="error" title="Could not load the dashboards" :description="loadError">
        <EButton label="Try again" type="secondary" outlined @click="load" />
      </EEmptyState>
    </ECard>

    <template v-else>
      <div class="dashboards__bar">
        <ESelect
          v-if="options.length"
          id="dashboard-choice"
          class="dashboards__choice"
          label="Dashboard"
          :show-clear="false"
          :options="options"
          :model-value="dashboard?.id ?? null"
          @update:model-value="$event && open($event)"
        />
        <div class="dashboards__actions">
          <EButton
            v-if="editable"
            label="Add report"
            prepend-icon="add_chart"
            type="secondary"
            outlined
            :disabled="full"
            @click="adding = true"
          />
          <EButton
            v-if="canCreate"
            label="New dashboard"
            prepend-icon="add"
            @click="naming = { visible: true, create: true }"
          />
          <EActionMenu v-if="menu.length" title="Dashboard" label="Dashboard actions" :items="menu" />
        </div>
      </div>
      <p v-if="dashboard" class="dashboards__hint">
        {{ dashboard.canEdit ? visibilityText(dashboard) : `By ${dashboard.ownerName} · read only` }}
      </p>
      <ECallout v-if="dashboard?.restrictedReports?.length" type="warning" title="Some people can't see every report">
        Sharing the dashboard doesn't share its reports. Closed for someone:
        {{ dashboard.restrictedReports.join(', ') }}.
      </ECallout>
      <p v-if="editable && full" class="dashboards__hint">A dashboard holds up to {{ MAX_BLOCKS }} reports.</p>

      <ECard v-if="loading" loading />

      <ECard v-else-if="notFound">
        <EEmptyState
          icon="search_off"
          title="Dashboard not found"
          description="It was deleted or is no longer shared with you."
        >
          <EButton
            label="Back to dashboards"
            type="secondary"
            outlined
            @click="router.push({ name: names.dashboards })"
          />
        </EEmptyState>
      </ECard>

      <ECard v-else-if="!dashboard">
        <EEmptyState
          icon="dashboard"
          title="No dashboards yet"
          description="A dashboard puts several reports on one screen."
        />
      </ECard>

      <ECard v-else-if="!dashboard.blocks.length">
        <EEmptyState
          icon="add_chart"
          title="This dashboard is empty"
          :description="editable ? 'Add a saved or standard report to it.' : 'Its owner has not added reports yet.'"
        />
      </ECard>

      <template v-else>
        <div class="dashboards__period">
          <ESelect
            id="dashboard-period"
            v-model="periodChoice"
            label="Period"
            :options="PERIOD_CHOICES"
            :show-clear="false"
          />
          <EInputDate
            v-if="periodChoice === 'CUSTOM'"
            id="dashboard-custom-period"
            v-model="customPeriod"
            label="Dates"
            range
          />
        </div>
        <EDashboardGrid :items="dashboard.blocks" :draggable="editable" @reorder="reorder">
          <template #default="{ item, index }">
            <DashboardBlock
              :block="item"
              :catalog="catalog"
              :service="reportService"
              :names="names"
              :period="period"
              :actions="blockActions(index)"
              :removable="editable"
              @remove="removeBlock(index)"
            >
              <template v-if="editable" #handle>
                <EIcon icon="drag_indicator" class="e-dashboard-grid__handle" aria-hidden="true" />
              </template>
            </DashboardBlock>
          </template>
        </EDashboardGrid>
      </template>
    </template>

    <DashboardNameModal
      v-model:visible="naming.visible"
      :title="naming.create ? 'New dashboard' : 'Rename dashboard'"
      :name="naming.create ? '' : dashboard?.name"
      :submit="submitName"
    />
    <DashboardAddModal v-model:visible="adding" :service="reportService" @add="addReport" />
    <ReportShareModal
      v-model:visible="sharing"
      noun="dashboard"
      :service="reportService"
      :report="dashboard"
      :can-publish="catalog?.canPublish"
      :submit="share"
      @shared="shared"
    />
  </div>
</template>

<style scoped>
.dashboards {
  display: flex;
  flex-direction: column;
  gap: var(--e-space-4);
  min-width: 0;
}

.dashboards__bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--e-space-3);
}

.dashboards__choice {
  flex: 1 1 14rem;
  max-width: 28rem;
  min-width: 0;
}

.dashboards__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--e-space-2);
  margin-left: auto;
}

.dashboards__hint {
  margin: 0;
  color: var(--e-color-text-secondary);
  font-size: var(--e-font-size-sm);
}

.dashboards__period {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 15rem), 1fr));
  align-items: start;
  gap: var(--e-space-3);
}
</style>
