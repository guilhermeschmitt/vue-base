import { describe, expect, it } from 'vitest';
import {
  askedFilters,
  askedQuestions,
  reportFileName,
  periodBody,
  periodDates,
  queryChanged,
  reportRoute,
  visibilityText,
  withAnswers,
} from '../src/views/reports/reportScreen';

const definition = {
  subject: 'services',
  groupBy: [{ field: 'late' }],
  values: [{ aggregation: 'COUNT', field: null }],
  columns: [],
  sort: [],
  output: 'BAR',
  defaultPeriod: 'LAST_3_MONTHS',
  filters: [
    { field: 'status', operator: 'EQ', values: ['OPEN'], askOnRun: false },
    { field: 'title', operator: 'CONTAINS', values: [], askOnRun: true },
    { field: 'title', operator: 'IS_NULL', values: [], askOnRun: true },
  ],
};

describe('telas de relatórios', () => {
  it('pergunta só os filtros marcados que têm valor e usa a resposta na execução', () => {
    const [asked, ...others] = askedFilters(definition);

    expect(others).toEqual([]);
    expect(asked.index).toBe(1);

    const sent = withAnswers(definition, { [asked.key]: ['x'] });

    expect(sent.filters.map((filter) => filter.values)).toEqual([['OPEN'], ['x'], []]);
    expect(definition.filters[1].values).toEqual([]);
  });

  it('pergunta também o filtro pelo resultado, sem misturar as respostas', () => {
    const having = [{ key: 'COUNT', operator: 'GT', values: [], askOnRun: true }];
    const asked = askedFilters({ ...definition, having });

    expect(asked.map((item) => item.errorKey)).toEqual(['filters.1', 'having.0']);
    expect(new Set(asked.map((item) => item.key)).size).toBe(2);

    const sent = withAnswers({ ...definition, having }, { [asked[0].key]: ['x'], [asked[1].key]: ['10'] });

    expect(sent.filters[1].values).toEqual(['x']);
    expect(sent.having).toEqual([{ ...having[0], values: ['10'] }]);
    expect(having[0].values).toEqual([]);

    const subject = { fields: [{ key: 'title', label: 'Title', type: 'TEXT' }] };
    expect(askedQuestions({ ...definition, having }, subject).map((item) => item.label)).toEqual([
      'Title contains',
      'Count of records greater than',
    ]);
  });

  it('mudar o filtro pelo resultado pede nova execução; definição antiga sem ele não', () => {
    const having = [{ key: 'COUNT', operator: 'GT', values: ['10'] }];
    expect(queryChanged(definition, { ...definition, having })).toBe(true);
    expect(queryChanged(definition, { ...definition, having: [] })).toBe(false);
    expect(queryChanged(definition, withAnswers(definition, {}))).toBe(false);
  });

  it('trocar só a forma de mostrar ou o período padrão não pede nova execução', () => {
    expect(queryChanged(definition, { ...definition, output: 'TABLE', defaultPeriod: 'CURRENT_YEAR' })).toBe(false);
    expect(queryChanged(definition, { ...definition, filters: [] })).toBe(true);
  });

  it('converte o período padrão e só devolve o intervalo completo', () => {
    const dates = periodDates('LAST_3_MONTHS', new Date(2026, 8, 15));

    expect(periodBody(dates)).toEqual({ from: '2026-07-01', to: '2026-09-15' });
    expect(periodBody([dates[0], null])).toBeNull();
    expect(periodBody([])).toBeNull();
  });

  it('abre o salvo pelo id e o padrão pela chave', () => {
    const names = { view: 'p.reports.view', standard: 'p.reports.standard' };
    expect(reportRoute({ id: 7 }, names)).toEqual({ name: 'p.reports.view', params: { reportId: 7 } });
    expect(reportRoute({ id: null, key: 'late' }, names)).toEqual({
      name: 'p.reports.standard',
      params: { key: 'late' },
    });
  });

  it('diz quem vê o relatório do usuário e limpa o nome do arquivo', () => {
    expect(visibilityText({ visibility: 'PRIVATE', sharedWith: [] })).toBe('Private · only you can see it');
    expect(visibilityText({ visibility: 'PRIVATE', sharedWith: [4] })).toBe('Shared with 1 person');
    expect(visibilityText({ visibility: 'COMPANY', sharedWith: [] })).toBe('Everyone at the company');
    expect(reportFileName('Late / on time?', 'csv')).toBe('Late on time.csv');
    expect(reportFileName(null, 'xlsx')).toBe('report.xlsx');
  });
});
