import { defineComponent, h } from 'vue';
import ReportHomeView from '../views/reports/ReportHomeView.vue';
import ReportView from '../views/reports/ReportView.vue';

/**
 * Telas de relatórios de um produto: lista, novo, salvo e padrão (e dashboards). O que muda por produto entra aqui.
 *
 * @example
 * reportRoutes({ module: 'flow', path: 'flow/reports', screen: 'FLOW_REPORTS', service: ReportService })
 *
 * @param {Object} options
 * @param {string} options.module prefixo dos nomes de rota (`<module>.reports.list`/`.create`/`.view`/`.standard`)
 * @param {string} options.path caminho da lista, sem a barra inicial
 * @param {string} options.screen tela do catálogo de permissões (`<screen>:VIEW`/`ADD`/`EDIT`/`DELETE`)
 * @param {Function} options.service classe que estende `ReportService`
 * @param {Function} [options.dashboardService] classe que estende `DashboardService`: liga a aba "Dashboards"
 *   (rotas `<module>.reports.dashboards` e `.dashboard`), com as mesmas permissões
 */
export default function reportRoutes({ module, path, screen, service, dashboardService }) {
  const names = {
    list: `${module}.reports.list`,
    create: `${module}.reports.create`,
    view: `${module}.reports.view`,
    standard: `${module}.reports.standard`,
    dashboards: `${module}.reports.dashboards`,
    dashboard: `${module}.reports.dashboard`,
  };
  const permissions = {
    READ: `${screen}:VIEW`,
    CREATE: `${screen}:ADD`,
    UPDATE: `${screen}:EDIT`,
    DELETE: `${screen}:DELETE`,
  };
  const config = { service, dashboardService, names, permissions };

  // Um componente por produto: indo dos relatórios de um para os de outro, o vue-router monta a tela de novo.
  const bind = (view, name) => defineComponent({ name, setup: () => () => h(view, { config }) });
  const Home = bind(ReportHomeView, `${module}ReportHome`);
  const Page = bind(ReportView, `${module}ReportPage`);

  const route = (suffix, name, component, permission) => ({
    path: `/${path}${suffix}`,
    name,
    component,
    meta: { permission },
  });

  return [
    route('', names.list, Home, permissions.READ),
    ...(dashboardService
      ? [
          route('/dashboards', names.dashboards, Home, permissions.READ),
          route('/dashboards/:dashboardId(\\d+)', names.dashboard, Home, permissions.READ),
        ]
      : []),
    route('/new', names.create, Page, permissions.CREATE),
    route('/:reportId(\\d+)', names.view, Page, permissions.READ),
    route('/standard/:key', names.standard, Page, permissions.READ),
  ];
}
