<script setup>
import { computed, onMounted, reactive, ref, shallowRef } from 'vue';
import { useRouter } from 'vue-router';
import { usePermission } from '../../composables/permission';
import EHeader from '../../components/misc/EHeader.vue';
import ECard from '../../components/panel/ECard.vue';
import EEmptyState from '../../components/panel/EEmptyState.vue';
import EButton from '../../components/button/EButton.vue';
import EIcon from '../../components/icon/EIcon.vue';
import EActionMenu from '../../components/overlay/EActionMenu.vue';
import ReportShareModal from './ReportShareModal.vue';
import { reportMeta, reportRoute } from './reportScreen';
import { useReportActions } from './useReportActions';

/**
 * Lista de relatórios de um produto (rota `<módulo>.reports.list`, criada pelo `reportRoutes`) em três grupos: padrão (só leitura, dá pra clonar), meus e
 * compartilhados comigo (os das pessoas que me incluíram e os da empresa). "Run" abre o relatório, que já executa.
 */
const props = defineProps({
  /** O que muda por produto, montado pelo `reportRoutes`: `{ service, names, permissions }`. */
  config: {
    type: Object,
    required: true,
  },
});

const router = useRouter();
const { hasPermission } = usePermission();
const { names, permissions } = props.config;
const service = new props.config.service();
const toRoute = (report) => reportRoute(report, names);
const { cloneReport, deleteReport } = useReportActions(service);

const GROUPS = [
  { key: 'standard', title: 'Standard', hint: 'Read only. Clone one to change it.' },
  {
    key: 'mine',
    title: 'My reports',
    hint: '',
    empty: { title: 'No reports of your own yet', description: 'Create one or clone a standard report.' },
  },
  {
    key: 'shared',
    title: 'Shared with me',
    hint: '',
    empty: { title: 'Nothing shared with you', description: 'Reports other people share with you show up here.' },
  },
];

const reports = shallowRef({ standard: [], mine: [], shared: [] });
const catalog = shallowRef(null);
const loading = ref(true);
const failed = ref(false);
const sharing = reactive({ visible: false, report: null });

const canCreate = computed(() => hasPermission(permissions.CREATE));

async function load() {
  loading.value = true;
  failed.value = false;
  try {
    [reports.value, catalog.value] = await Promise.all([service.getSaved(), service.getCatalog()]);
  } catch {
    failed.value = true;
  } finally {
    loading.value = false;
  }
}

onMounted(load);

function actions(report) {
  const items = [];
  if (canCreate.value) {
    items.push({
      label: 'Clone',
      icon: 'content_copy',
      onClick: async () => {
        const copy = await cloneReport(report);
        if (copy) router.push(toRoute(copy));
      },
    });
  }
  if (report.canEdit && hasPermission(permissions.UPDATE)) {
    items.push({ label: 'Share', icon: 'share', onClick: () => Object.assign(sharing, { visible: true, report }) });
  }
  if (report.canDelete && hasPermission(permissions.DELETE)) {
    items.push({ label: 'Delete', icon: 'delete', danger: true, onClick: () => deleteReport(report, load) });
  }
  return items;
}
</script>

<template>
  <div class="reports">
    <EHeader
      title="Reports"
      :create-route="names.create"
      button-label="New report"
      :create-permission="permissions.CREATE"
    />

    <ECard v-if="failed">
      <EEmptyState icon="error" title="Could not load the reports" description="Check your connection and try again.">
        <EButton label="Try again" type="secondary" outlined @click="load" />
      </EEmptyState>
    </ECard>

    <template v-else>
      <section v-for="group in GROUPS" :key="group.key" :aria-labelledby="`reports-${group.key}`" class="group">
        <div>
          <h2 :id="`reports-${group.key}`" class="group__title">{{ group.title }}</h2>
          <p v-if="group.hint" class="group__hint">{{ group.hint }}</p>
        </div>

        <ul v-if="loading" class="group__grid" aria-busy="true">
          <li v-for="index in 3" :key="index"><ECard loading /></li>
        </ul>

        <ECard v-else-if="!reports[group.key].length && group.empty">
          <EEmptyState icon="query_stats" :title="group.empty.title" :description="group.empty.description" />
        </ECard>

        <ul v-else class="group__grid">
          <li v-for="report in reports[group.key]" :key="report.id ?? report.key">
            <ECard class="report">
              <article class="report__body">
                <h3 class="report__name">
                  <RouterLink :to="toRoute(report)">{{ report.name }}</RouterLink>
                </h3>
                <p v-if="report.description" class="report__description">{{ report.description }}</p>
                <p class="report__meta">{{ reportMeta(report, group.key, catalog) }}</p>
                <p v-if="report.invalidFields?.length" class="report__warning">
                  <EIcon icon="warning" size="small" aria-hidden="true" />
                  Uses fields that are no longer available
                </p>
                <div class="report__actions">
                  <EButton
                    label="Run"
                    prepend-icon="play_arrow"
                    type="secondary"
                    outlined
                    size="small"
                    :aria-label="`Run ${report.name}`"
                    @click="router.push(toRoute(report))"
                  />
                  <EActionMenu title="Actions" :label="`Actions for ${report.name}`" :items="actions(report)" />
                </div>
              </article>
            </ECard>
          </li>
        </ul>
      </section>
    </template>

    <ReportShareModal
      :service="service"
      v-model:visible="sharing.visible"
      :report="sharing.report"
      :can-publish="catalog?.canPublish"
      @shared="load"
    />
  </div>
</template>

<style scoped>
.reports,
.group {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.reports {
  gap: var(--e-space-6);
}

.group {
  gap: var(--e-space-3);
}

.group__title {
  margin: 0;
  color: var(--e-color-text);
  font-family: var(--e-font-family-heading);
  font-size: var(--e-font-size-lg);
  font-weight: var(--e-font-weight-semibold);
}

.group__hint {
  margin: var(--e-space-1) 0 0;
  color: var(--e-color-text-secondary);
  font-size: var(--e-font-size-sm);
}

.group__grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 18rem), 1fr));
  gap: var(--e-space-3);
  margin: 0;
  padding: 0;
  list-style: none;
}

/* Cards da mesma linha com a mesma altura e as ações no rodapé. */
.report {
  height: 100%;
}

.report :deep(.e-card__body) {
  flex: 1;
}

.report__body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: var(--e-space-2);
  min-width: 0;
}

.report__name,
.report__description,
.report__meta,
.report__warning {
  margin: 0;
  overflow-wrap: anywhere;
}

.report__name {
  font-size: var(--e-font-size-md);
  font-weight: var(--e-font-weight-semibold);
}

.report__name a {
  color: var(--e-color-text);
  text-decoration: none;
}

.report__name a:hover,
.report__name a:focus-visible {
  color: var(--e-color-primary);
  text-decoration: underline;
}

.report__description,
.report__meta,
.report__warning {
  color: var(--e-color-text-secondary);
  font-size: var(--e-font-size-sm);
}

.report__warning {
  display: flex;
  align-items: center;
  gap: var(--e-space-1);
}

.report__warning :deep(.e-icon) {
  color: var(--e-color-warning);
}

.report__actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--e-space-2);
  margin-top: auto;
  padding-top: var(--e-space-2);
}
</style>
