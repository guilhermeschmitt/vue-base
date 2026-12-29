import { flushPromises, mount } from '@vue/test-utils';
import { createMemoryHistory, createRouter } from 'vue-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import '../src/Core';
import ReportShareModal from '../src/views/reports/ReportShareModal.vue';
import DashboardBlock from '../src/views/reports/DashboardBlock.vue';
import DashboardsView from '../src/views/reports/DashboardsView.vue';
import {
  dashboardBody,
  dashboardOptions,
  initialDashboard,
  moveItem,
  newBlock,
  periodOverride,
  reportOptions,
} from '../src/views/reports/dashboardScreen';
import { catalog, definition, numberResult } from './support/reportFixtures';

describe('dashboardScreen', () => {
  const list = {
    mine: [{ id: 1, name: 'A', isDefault: false }],
    shared: [{ id: 2, name: 'B', ownerName: 'Ana', isDefault: true }],
  };

  it('abre a padrão; sem padrão, a primeira', () => {
    expect(initialDashboard(list).id).toBe(2);
    expect(initialDashboard({ mine: [], shared: [{ id: 3 }] }).id).toBe(3);
    expect(initialDashboard({ mine: [], shared: [] })).toBe(null);
  });

  it('o seletor diz de quem é e qual é a padrão', () => {
    expect(dashboardOptions(list).map((option) => option.label)).toEqual(['A', 'B · by Ana · default']);
  });

  it('o bloco novo aponta para o salvo pelo id e para o padrão pela chave', () => {
    const options = reportOptions({ mine: [{ id: 7, name: 'R' }], standard: [{ id: null, key: 'k', name: 'S' }] });
    expect(options.map((option) => option.value)).toEqual(['id:7', 'key:k']);
    expect(newBlock(options[0].report, 1)).toMatchObject({ reportId: 7, reportKey: null, width: 'FULL' });
    expect(newBlock(options[1].report, 2)).toMatchObject({ reportId: null, reportKey: 'k' });
  });

  it('grava só a referência e a largura de cada bloco', () => {
    const dashboard = { name: 'A', visibility: 'PRIVATE', sharedWith: [], blocks: [newBlock({ id: 7 }, 1)] };
    expect(dashboardBody(dashboard, { name: 'B' })).toEqual({
      name: 'B',
      visibility: 'PRIVATE',
      sharedWith: [],
      blocks: [{ reportId: 7, reportKey: null, width: 'FULL' }],
    });
  });

  it('sem escolha no topo, cada bloco fica com o próprio período', () => {
    const today = new Date(2026, 8, 15);
    expect(periodOverride('OWN', [], today)).toBe(null);
    expect(periodOverride('LAST_3_MONTHS', [], today)).toEqual({ from: '2026-07-01', to: '2026-09-15' });
    expect(periodOverride('CUSTOM', [new Date(2026, 0, 2)], today)).toBe(null);
    expect(periodOverride('CUSTOM', [new Date(2026, 0, 2), new Date(2026, 0, 3)], today)).toEqual({
      from: '2026-01-02',
      to: '2026-01-03',
    });
  });

  it('move sem sair da lista', () => {
    expect(moveItem([1, 2, 3], 0, 1)).toEqual([2, 1, 3]);
    expect(moveItem([1, 2, 3], 0, -1)).toEqual([1, 2, 3]);
  });
});

describe('DashboardBlock', () => {
  let wrapper;
  afterEach(() => wrapper?.unmount());

  const names = { view: 'view', standard: 'standard' };
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: {} },
      { path: '/r/:reportId', name: 'view', component: {} },
    ],
  });
  const report = (changes) => ({ id: 7, name: 'Late', definition: { ...definition, ...changes }, invalidFields: [] });
  const show = (block, service, props = {}) =>
    mount(DashboardBlock, {
      props: { block, service, catalog, names, ...props },
      global: { plugins: [router] },
    });

  it('executa sozinho, com o período padrão, e de novo quando o período do topo muda', async () => {
    const service = { run: vi.fn().mockResolvedValue(numberResult) };
    wrapper = show({ status: 'OK', report: report({ output: 'NUMBER', groupBy: [], sort: [] }) }, service);
    await flushPromises();
    expect(wrapper.text()).toContain('1,284.5 h');
    expect(service.run).toHaveBeenCalledTimes(1);
    expect(service.run.mock.calls[0][0].period.from).toMatch(/-01$/);

    await wrapper.setProps({ period: { from: '2026-01-01', to: '2026-01-31' } });
    await flushPromises();
    expect(service.run.mock.calls[1][0].period).toEqual({ from: '2026-01-01', to: '2026-01-31' });
  });

  const run = () => wrapper.findAll('button').find((button) => button.text().endsWith('Run'));

  it('com filtro perguntado, só executa depois de a pessoa responder', async () => {
    const service = { run: vi.fn().mockResolvedValue(numberResult) };
    const filters = [{ field: 'department', operator: 'EQ', values: [], askOnRun: true }];
    wrapper = show({ status: 'OK', report: report({ filters }) }, service);
    await flushPromises();
    await run().trigger('click');
    expect(service.run).not.toHaveBeenCalled();

    await wrapper.find('input').setValue('Sales');
    await run().trigger('click');
    await flushPromises();
    expect(service.run.mock.calls[0][0].definition.filters[0].values).toEqual(['Sales']);
  });

  it('com filtro pelo resultado perguntado, espera a resposta e a envia', async () => {
    const having = [{ key: 'COUNT', operator: 'GT', values: [], askOnRun: true }];
    const service = { run: vi.fn().mockResolvedValue(numberResult) };
    wrapper = show({ status: 'OK', report: report({ having }) }, service);
    await flushPromises();
    expect(service.run).not.toHaveBeenCalled();

    expect(wrapper.text()).toContain('Count of records greater than');
    await wrapper.find('form input').setValue('10');
    await wrapper.find('form').trigger('submit');
    await flushPromises();

    expect(service.run.mock.calls[0][0].definition.having[0].values).toEqual(['10']);
  });

  it('a falha fica no bloco, com nova tentativa', async () => {
    const service = { run: vi.fn().mockRejectedValue(new Error('down')) };
    wrapper = show({ status: 'OK', report: report() }, service);
    await flushPromises();
    expect(wrapper.text()).toContain('Could not run the report');
    expect(wrapper.text()).toContain('Try again');
  });

  it('sem acesso não mostra nome nem executa; excluído deixa o dono remover', async () => {
    const service = { run: vi.fn() };
    wrapper = show({ status: 'NO_ACCESS', report: null }, service, { removable: true });
    expect(wrapper.text()).toContain("You don't have access to this report");
    expect(wrapper.text()).not.toContain('Remove block');
    await wrapper.setProps({ block: { status: 'MISSING', report: null } });
    expect(wrapper.text()).toContain('This report no longer exists');
    await wrapper
      .findAll('button')
      .find((button) => button.text() === 'Remove block')
      .trigger('click');
    expect(wrapper.emitted('remove')).toHaveLength(1);
    expect(service.run).not.toHaveBeenCalled();
  });
});

describe('ReportShareModal de dashboard', () => {
  it('avisa que os relatórios não vão junto e grava pela função recebida', async () => {
    const service = { getShareOptions: vi.fn().mockResolvedValue([]) };
    const submit = vi.fn().mockResolvedValue({ restrictedReports: [] });
    const wrapper = mount(ReportShareModal, {
      props: {
        noun: 'dashboard',
        service,
        submit,
        report: { id: 1, name: 'Team', visibility: 'PRIVATE', sharedWith: [] },
        visible: false,
      },
      attachTo: document.body,
    });
    await wrapper.setProps({ visible: true });
    await flushPromises();
    expect(document.body.textContent).toContain("Sharing the dashboard doesn't share its reports");
    [...document.querySelectorAll('button')].find((button) => button.textContent.includes('Save sharing')).click();
    await flushPromises();
    expect(submit).toHaveBeenCalledWith({ visibility: 'PRIVATE', sharedWith: [] });
    expect(wrapper.emitted('shared')).toHaveLength(1);
    wrapper.unmount();
  });
});

describe('DashboardsView', () => {
  it('abrindo a aba sem id, vai para a padrão e termina de carregar', async () => {
    class Reports {
      getCatalog = async () => catalog;
    }
    class Dashboards {
      getDashboards = async () => ({ mine: [{ id: 5, name: 'Team', isDefault: true }], shared: [] });
      getDashboard = async () => ({ id: 5, name: 'Team', visibility: 'PRIVATE', canEdit: true, blocks: [] });
    }
    const names = { dashboards: 'd', dashboard: 'one' };
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/d', name: 'd', component: {} },
        { path: '/d/:dashboardId', name: 'one', component: {} },
      ],
    });
    await router.push('/d');
    const config = { service: Reports, dashboardService: Dashboards, names, permissions: {} };
    const wrapper = mount(DashboardsView, { props: { config }, global: { plugins: [router] } });
    await flushPromises();

    expect(router.currentRoute.value.params.dashboardId).toBe('5');
    expect(wrapper.text()).toContain('This dashboard is empty');
    wrapper.unmount();
  });
});
