<script setup>
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import EHeader from '../../components/misc/EHeader.vue';
import ETabs from '../../components/panel/ETabs.vue';
import ReportListView from './ReportListView.vue';
import DashboardsView from './DashboardsView.vue';

/**
 * Tela "Reports" de um produto: a lista de relatórios e, no produto que tem dashboards, a aba "Dashboards". A aba
 * ativa vem da rota.
 */
const props = defineProps({
  /** Montado pelo `reportRoutes`. */
  config: {
    type: Object,
    required: true,
  },
});

const TABS = [
  { key: 'reports', label: 'Reports' },
  { key: 'dashboards', label: 'Dashboards' },
];

const { names, permissions } = props.config;
const route = useRoute();
const router = useRouter();
const tab = computed(() => ([names.dashboards, names.dashboard].includes(route.name) ? 'dashboards' : 'reports'));

function select(key) {
  if (key !== tab.value) router.push({ name: key === 'dashboards' ? names.dashboards : names.list });
}
</script>

<template>
  <div class="reports-home">
    <EHeader
      title="Reports"
      :create-route="tab === 'reports' ? names.create : undefined"
      button-label="New report"
      :create-permission="permissions.CREATE"
    />

    <ETabs
      v-if="config.dashboardService"
      label="Reports sections"
      :tabs="TABS"
      :model-value="tab"
      @update:model-value="select"
    >
      <template #reports><ReportListView :config="config" /></template>
      <template #dashboards><DashboardsView :config="config" /></template>
    </ETabs>
    <ReportListView v-else :config="config" />
  </div>
</template>

<style scoped>
.reports-home {
  display: flex;
  flex-direction: column;
  gap: var(--e-space-4);
  min-width: 0;
}
</style>
