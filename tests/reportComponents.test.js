import { mount } from '@vue/test-utils';
import { createMemoryHistory, createRouter } from 'vue-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import '../src/Core';
import EReportBuilder from '../src/components/data/EReportBuilder.vue';
import EReportResult from '../src/components/data/EReportResult.vue';
import EReportPrint from '../src/components/data/EReportPrint.vue';
import { catalog, definition, listResult, numberResult, result } from './support/reportFixtures';

let wrapper;
afterEach(() => wrapper?.unmount());

const last = () => wrapper.emitted('update:modelValue').at(-1)[0];
const button = (label) => wrapper.find(`button[aria-label="${label}"]`);

async function addTo(fieldLabel, zone) {
  await button(`Add ${fieldLabel}`).trigger('click');
  const item = [...document.querySelectorAll('[role="menuitem"]')].find((el) => el.textContent.includes(zone));
  item.click();
}

describe('EReportBuilder', () => {
  const build = (modelValue) => mount(EReportBuilder, { props: { catalog, modelValue }, attachTo: document.body });

  it('adiciona um campo pelo botão, sem arrastar', async () => {
    wrapper = build({ ...definition, groupBy: [], sort: [] });
    await addTo('Department', 'Group by');
    expect(last().groupBy).toEqual([{ field: 'department' }]);
    await addTo('Worked hours', 'Values: Average');
    expect(last().values.at(-1)).toEqual({ aggregation: 'AVG', field: 'workedHours' });
  });

  it('remover um agrupamento leva a ordenação junto', async () => {
    wrapper = build(definition);
    await button('Remove Registration date from Group by').trigger('click');
    expect(last()).toMatchObject({ groupBy: [{ field: 'late' }], sort: [] });
  });
});

describe('EReportResult', () => {
  // O `ETable` usa a rota atual.
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/', component: {} }] });
  const show = (props) =>
    mount(EReportResult, { props: { catalog, subject: 'services', ...props }, global: { plugins: [router] } });

  it('mostra o número único', () => {
    wrapper = show({ result: numberResult, output: 'NUMBER' });
    expect(wrapper.text()).toContain('1,284.5 h');
  });

  it('pizza com dois agrupamentos vira tabela e diz por quê', () => {
    wrapper = show({ result, output: 'PIE' });
    expect(wrapper.text()).toContain('A pie takes a single grouping. Showing a table instead.');
  });

  it('na folha de impressão sai com todas as linhas, sem paginação', () => {
    wrapper = show({ result: listResult, output: 'TABLE', print: true });
    expect(wrapper.findAll('tbody tr')).toHaveLength(120);
    expect(wrapper.find('nav').exists()).toBe(false);
  });

  it('o botão monta a folha no body, abre a impressão e desmonta depois', async () => {
    const print = vi.spyOn(window, 'print').mockImplementation(() => {});
    wrapper = mount(EReportPrint, {
      props: {
        catalog,
        definition,
        result,
        output: 'TABLE',
        period: { from: '2026-07-01', to: '2026-09-30' },
        title: 'Late',
      },
      global: { plugins: [router] },
    });
    await wrapper.find('button').trigger('click');
    await vi.waitFor(() => expect(print).toHaveBeenCalled());
    const sheet = document.querySelector('body > .e-report-print');
    expect(sheet.textContent).toContain('Status is not Cancelled');
    expect(document.title).toBe('Late');
    window.dispatchEvent(new Event('afterprint'));
    await wrapper.vm.$nextTick();
    expect(document.querySelector('.e-report-print')).toBeNull();
    print.mockRestore();
  });

  it('pagina a tabela, avisa do corte e cai pra tabela quando não dá gráfico', async () => {
    wrapper = show({ result: listResult, output: 'BAR' });
    expect(wrapper.text()).toContain('Showing a table instead');
    expect(wrapper.text()).toContain('5,000 rows');
    expect(wrapper.findAll('tbody tr')).toHaveLength(50);
    await button('Next page').trigger('click');
    expect(wrapper.text()).toContain('51–100 of 120');
  });
});
