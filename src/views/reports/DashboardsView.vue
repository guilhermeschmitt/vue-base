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
import ESelect from '../../components/form/ESelect.vue';
import EActionMenu from '../../components/overlay/EActionMenu.vue';
import DashboardBlock from './DashboardBlock.vue';
import DashboardNameModal from './DashboardNameModal.vue';
import DashboardAddModal from './DashboardAddModal.vue';
import { MAX_BLOCKS, dashboardBody, dashboardOptions, initialDashboard, newBlock } from './dashboardScreen';

/**
 * Aba "Dashboards" de um produto (rotas `<módulo>.reports.dashboards` e `.dashboard`): escolhe, cria, renomeia e
 * exclui dashboards e põe relatórios nela. Cada mudança é gravada na hora, em ordem.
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
let request = 0;
let nextKey = 0;
let saving = Promise.resolve();

const options = computed(() => dashboardOptions(list.value));
const canCreate = computed(() => hasPermission(permissions.CREATE));
const editable = computed(() => !!dashboard.value?.canEdit && hasPermission(permissions.UPDATE));
const canDelete = computed(() => !!dashboard.value?.canDelete && hasPermission(permissions.DELETE));
const full = computed(() => (dashboard.value?.blocks.length ?? 0) >= MAX_BLOCKS);

const keyed = (loaded) => ({ ...loaded, blocks: loaded.blocks.map((block) => ({ ...block, key: ++nextKey })) });

const open = (id) => router.push({ name: names.dashboard, params: { dashboardId: id } });

async function loadList() {
  list.value = await service.getDashboards();
}

async function load() {
  const id = ++request;
  const wanted = route.params.dashboardId;
  if (wanted && String(dashboard.value?.id) === wanted) return;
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

function blockActions(index) {
  if (!editable.value) return [];
  return [{ label: 'Remove', icon: 'delete', danger: true, onClick: () => removeBlock(index) }];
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

      <ul v-else class="dashboards__blocks">
        <li v-for="(block, index) in dashboard.blocks" :key="block.key">
          <DashboardBlock
            :block="block"
            :catalog="catalog"
            :service="reportService"
            :names="names"
            :actions="blockActions(index)"
            :removable="editable"
            @remove="removeBlock(index)"
          />
        </li>
      </ul>
    </template>

    <DashboardNameModal
      v-model:visible="naming.visible"
      :title="naming.create ? 'New dashboard' : 'Rename dashboard'"
      :name="naming.create ? '' : dashboard?.name"
      :submit="submitName"
    />
    <DashboardAddModal v-model:visible="adding" :service="reportService" @add="addReport" />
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

.dashboards__blocks {
  display: flex;
  flex-direction: column;
  gap: var(--e-space-4);
  margin: 0;
  padding: 0;
  list-style: none;
}
</style>
