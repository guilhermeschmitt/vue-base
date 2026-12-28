import { describe, expect, it } from 'vitest';
import '../src/Core';
import reportRoutes from '../src/router/reportRoutes';

class Service {}

const routesOf = (module, screen) => reportRoutes({ module, path: `${module}/reports`, screen, service: Service });

describe('reportRoutes', () => {
  it('cria as quatro rotas do produto com as permissões da tela', () => {
    const routes = routesOf('front-desk', 'FRONT_DESK_REPORTS');

    expect(routes.map((route) => [route.name, route.path, route.meta.permission])).toEqual([
      ['front-desk.reports.list', '/front-desk/reports', 'FRONT_DESK_REPORTS:VIEW'],
      ['front-desk.reports.create', '/front-desk/reports/new', 'FRONT_DESK_REPORTS:ADD'],
      ['front-desk.reports.view', '/front-desk/reports/:reportId(\\d+)', 'FRONT_DESK_REPORTS:VIEW'],
      ['front-desk.reports.standard', '/front-desk/reports/standard/:key', 'FRONT_DESK_REPORTS:VIEW'],
    ]);
  });

  it('não reaproveita a tela de um produto no outro', () => {
    const [list, create, view] = routesOf('flow', 'FLOW_REPORTS');
    const [otherList, otherCreate] = routesOf('workout', 'WORKOUT_REPORTS');

    expect(list.component).not.toBe(otherList.component);
    expect(create.component).not.toBe(otherCreate.component);
    expect(create.component).toBe(view.component);
  });

  it('com dashboardService, cria as rotas da aba Dashboards com a permissão de ver', () => {
    const routes = reportRoutes({
      module: 'flow',
      path: 'flow/reports',
      screen: 'FLOW_REPORTS',
      service: Service,
      dashboardService: Service,
    });
    const dashboards = routes.filter((route) => route.name.includes('dashboard'));

    expect(dashboards.map((route) => [route.name, route.path, route.meta.permission])).toEqual([
      ['flow.reports.dashboards', '/flow/reports/dashboards', 'FLOW_REPORTS:VIEW'],
      ['flow.reports.dashboard', '/flow/reports/dashboards/:dashboardId(\\d+)', 'FLOW_REPORTS:VIEW'],
    ]);
    // A mesma tela da lista: trocar de aba não remonta.
    expect(dashboards[0].component).toBe(routes[0].component);
  });
});
