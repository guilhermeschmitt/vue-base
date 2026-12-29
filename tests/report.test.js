import { describe, expect, it } from 'vitest';
import {
  buildReportChart,
  buildReportPie,
  describeReportFilters,
  describeReportHaving,
  reportHavingField,
  reportHavingOperators,
  reportPeriodText,
  buildReportTable,
  createReportDefinition,
  formatReportValue,
  normalizeReportDefinition,
  reportColumns,
  resolveReportPeriod,
  validateReportDefinition,
} from '../src/utils/report';
import { catalog, definition, listResult, result } from './support/reportFixtures';

const services = catalog.subjects[0];
const validate = (changes, options) => validateReportDefinition({ ...definition, ...changes }, catalog, options);

describe('validateReportDefinition', () => {
  it('aceita a definição do contrato', () => expect(validate({})).toEqual({}));

  it('pede o assunto', () => {
    expect(validateReportDefinition(createReportDefinition(), catalog)).toHaveProperty('subject');
  });

  it('pede valor ou coluna, nunca os dois', () => {
    expect(validate({ values: [] })).toHaveProperty('values');
    expect(validate({ columns: ['status'] })).toHaveProperty('values');
  });

  it('limita o agrupamento e exige a granularidade da data', () => {
    const groupBy = [{ field: 'status' }, { field: 'late' }, { field: 'department' }];
    expect(validate({ groupBy })).toHaveProperty('groupBy');
    expect(validate({ groupBy: [{ field: 'registrationDate' }] })).toHaveProperty('groupBy');
  });

  it('recusa campo fora do catálogo', () => {
    expect(validate({ values: [{ aggregation: 'SUM', field: 'gone' }] })).toHaveProperty('values');
    expect(validate({ filters: [{ field: 'gone', operator: 'EQ', values: ['x'] }] })).toHaveProperty(['filters.0']);
  });

  it('confere o valor do filtro, menos o perguntado na execução', () => {
    const between = { field: 'registrationDate', operator: 'BETWEEN', values: ['2026-01-01', ''] };
    expect(validate({ filters: [between] })).toHaveProperty(['filters.0']);
    const asked = { ...between, askOnRun: true };
    expect(validate({ filters: [asked] })).toEqual({});
    expect(validate({ filters: [asked] }, { forRun: true })).toHaveProperty(['filters.0']);
    expect(validate({ filters: [{ field: 'status', operator: 'IS_NULL', values: [] }] })).toEqual({});
  });

  it('confere o tipo de saída', () => {
    expect(validate({ output: 'NUMBER' })).toHaveProperty('output');
    expect(validate({ output: 'NUMBER', groupBy: [], sort: [] })).toEqual({});
    expect(validate({ output: 'LINE', groupBy: [], sort: [] })).toHaveProperty('output');
    expect(validate({ values: [], groupBy: [], columns: ['status'], sort: [] })).toHaveProperty('output');
  });
});

describe('definição', () => {
  it('lista as colunas do resultado', () => {
    expect(reportColumns(definition, services).map((column) => column.key)).toEqual([
      'registrationDate',
      'late',
      'COUNT',
    ]);
  });

  it('tira a ordenação de coluna removida sem mudar a original', () => {
    const changed = { ...definition, groupBy: [] };
    expect(normalizeReportDefinition(changed, services).sort).toEqual([]);
    expect(changed.sort).toHaveLength(1);
  });
});

describe('resolveReportPeriod', () => {
  const today = new Date(2026, 1, 15);

  it.each([
    ['CURRENT_MONTH', '2026-02-01'],
    ['LAST_30_DAYS', '2026-01-17'],
    ['LAST_3_MONTHS', '2025-12-01'],
    ['LAST_12_MONTHS', '2025-03-01'],
    ['CURRENT_YEAR', '2026-01-01'],
  ])('%s', (period, from) => {
    expect(resolveReportPeriod(period, today)).toEqual({ from, to: '2026-02-15' });
  });
});

describe('resultado', () => {
  it('formata pelo tipo da coluna', () => {
    expect(formatReportValue('2026-07', { type: 'DATE', granularity: 'MONTH' })).toBe('Jul 2026');
    expect(formatReportValue('2026', { type: 'DATE', granularity: 'YEAR' })).toBe('2026');
    expect(formatReportValue(false, { type: 'BOOLEAN' })).toBe('No');
    expect(formatReportValue(1234.567, { type: 'NUMBER', unit: 'HOURS' })).toBe('1,234.57 h');
    expect(formatReportValue(null, { type: 'TEXT' })).toBe('—');
  });

  it('monta a tabela com o rótulo do enum', () => {
    const table = buildReportTable(listResult, services);
    expect(table.headers[1]).toEqual({ field: 'c1', label: 'Status' });
    expect(table.rows[0]).toMatchObject({ id: 0, c0: 'Support', c1: 'Open', c2: '1 Sep 2026' });
  });

  it('usa o segundo agrupamento como série, empilhada numa contagem', () => {
    const chart = buildReportChart(result, services);
    expect(chart.labels).toEqual(['Jul 2026', 'Aug 2026', 'Sep 2026']);
    expect(chart.datasets).toEqual([
      { label: 'Late: No', data: [31, 38, 35] },
      { label: 'Late: Yes', data: [6, 9, 0] },
    ]);
    expect(chart.stacked).toBe(true);
  });

  it('não empilha média nem inventa zero', () => {
    const columns = [result.columns[0], result.columns[1], { ...result.columns[2], key: 'AVG:workedHours' }];
    const chart = buildReportChart({ ...result, columns }, services);
    expect(chart.stacked).toBe(false);
    expect(chart.datasets[1].data[2]).toBeNull();
  });

  it('desiste do gráfico com séries demais ou sem agrupamento', () => {
    const rows = Array.from({ length: 7 }, (_, index) => ['2026-07', `d${index}`, 1]);
    expect(buildReportChart({ ...result, rows }, services).reason).toMatch('7 series');
    expect(buildReportChart(listResult, services)).toHaveProperty('reason');
  });
});

describe('pizza', () => {
  const column = (key, role, type = 'NUMBER') => ({ key, label: key, type, role, granularity: null, unit: null });
  const pie = (rows, value = 'COUNT') =>
    buildReportPie(
      { columns: [column('department', 'GROUP', 'TEXT'), column(value, 'VALUE')], rows, truncated: false },
      services,
    );

  it('pede agrupamento, como as barras', () => {
    expect(validate({ output: 'PIE' })).toEqual({});
    expect(validate({ output: 'PIE', groupBy: [], sort: [] })).toHaveProperty('output');
  });

  it('com até 5 fatias, da maior para a menor, sem as zeradas', () => {
    const chart = pie([
      ['a', 1],
      ['b', 5],
      ['c', 0],
      [null, 3],
    ]);
    expect(chart.labels).toEqual(['b', '—', 'a']);
    expect(chart.datasets[0].data).toEqual([5, 3, 1]);
    expect(pie(['a', 'b', 'c', 'd', 'e'].map((name) => [name, 1])).labels).not.toContain('Others');
  });

  it('junta em "Others" o que passa das 5 maiores', () => {
    const rows = [1, 9, 2, 8, 3, 7, 4].map((amount) => [`d${amount}`, amount]);
    const chart = pie(rows, 'SUM:workedHours');
    expect(chart.labels).toEqual(['d9', 'd8', 'd7', 'd4', 'd3', 'Others']);
    expect(chart.datasets[0].data).toEqual([9, 8, 7, 4, 3, 3]);
    expect(chart.datasets[0].tones.at(-1)).toBe('neutral');
  });

  it.each(['AVG:workedHours', 'MIN:workedHours', 'MAX:workedHours'])('cai na tabela com %s', (key) => {
    expect(pie([['a', 1]], key).reason).toMatch('count or a sum');
  });

  it('cai na tabela com dois agrupamentos, dois valores, sem agrupamento, negativo ou tudo zero', () => {
    expect(buildReportPie(result, services).reason).toMatch('single grouping');
    const two = {
      columns: [column('department', 'GROUP', 'TEXT'), column('COUNT', 'VALUE'), column('SUM:x', 'VALUE')],
      rows: [['a', 1, 2]],
    };
    expect(buildReportPie(two, services).reason).toMatch('single value');
    expect(buildReportPie(listResult, services).reason).toMatch('cannot be drawn');
    expect(pie([['a', -1]], 'SUM:x').reason).toMatch('negative');
    expect(pie([['a', 0]]).reason).toMatch('nothing above zero');
  });
});

describe('folha de impressão', () => {
  it('escreve o período com o campo de data do assunto', () => {
    expect(reportPeriodText({ from: '2026-07-01', to: '2026-09-30' }, services)).toBe(
      'Period (Registration date): 1 Jul 2026 – 30 Sep 2026',
    );
    expect(reportPeriodText(null, services)).toBe('');
  });

  it('escreve os filtros por extenso, com o rótulo do enum', () => {
    const filters = [
      { field: 'status', operator: 'NOT_IN', values: ['DONE', 'CANCELLED'] },
      { field: 'registrationDate', operator: 'BETWEEN', values: ['2026-07-01', '2026-07-31'] },
      { field: 'late', operator: 'EQ', values: ['true'] },
      { field: 'department', operator: 'IS_NULL', values: [] },
      { field: 'workedHours', operator: 'GT', values: ['1500'] },
    ];
    expect(describeReportFilters({ filters }, services)).toEqual([
      'Status is none of Done, Cancelled',
      'Registration date between 1 Jul 2026 and 31 Jul 2026',
      'Late is Yes',
      'Department is empty',
      'Worked hours greater than 1,500',
    ]);
  });
});

describe('filtro pelo resultado', () => {
  const more = { key: 'COUNT', operator: 'GT', values: ['10'], askOnRun: false };

  it('nasce vazio e aceita definição sem `having`', () => {
    expect(createReportDefinition().having).toEqual([]);
    expect(validate({ having: undefined })).toEqual({});
    expect(validate({ having: null })).toEqual({});
    expect(describeReportHaving(definition, services)).toEqual([]);
  });

  it('o tipo do valor é número, menos no mínimo e no máximo, que seguem o campo', () => {
    expect(reportHavingField('COUNT', services).type).toBe('NUMBER');
    expect(reportHavingField('AVG:workedHours', services).type).toBe('NUMBER');
    expect(reportHavingField('MAX:registrationDate', services).type).toBe(
      services.fields.find((field) => field.key === 'registrationDate').type,
    );
    expect(reportHavingField('SUM:gone', services)).toBeNull();
  });

  it('só oferece comparações', () => {
    expect(reportHavingOperators('NUMBER').map((option) => option.value)).toEqual([
      'EQ',
      'NE',
      'GT',
      'GE',
      'LT',
      'LE',
      'BETWEEN',
    ]);
    expect(reportHavingOperators('DATE').find((option) => option.value === 'GT').label).toBe('after');
  });

  it('tira o filtro de um valor removido, e todos sem agrupamento', () => {
    const values = [{ aggregation: 'COUNT', field: null }];
    const having = [more, { ...more, key: 'SUM:workedHours' }, { ...more, operator: 'LT' }];
    const kept = normalizeReportDefinition({ ...definition, values, having }, services).having;
    expect(kept.map((item) => item.operator)).toEqual(['GT', 'LT']);
    expect(normalizeReportDefinition({ ...definition, groupBy: [], having }, services).having).toEqual([]);
  });

  it('valida a chave, a condição, o valor, o agrupamento e o limite', () => {
    expect(validate({ having: [more, more] })).toEqual({});
    expect(validate({ having: [{ ...more, key: 'SUM:workedHours' }] })).toHaveProperty(['having.0']);
    expect(validate({ having: [{ ...more, operator: 'CONTAINS' }] })).toHaveProperty(['having.0']);
    expect(validate({ having: [{ ...more, values: [] }] })).toHaveProperty(['having.0']);
    expect(validate({ having: [{ ...more, operator: 'BETWEEN' }] })).toHaveProperty(['having.0']);
    expect(validate({ groupBy: [], sort: [], having: [more] })).toHaveProperty(['having.0']);
    expect(validate({ having: Array(11).fill(more) })).toHaveProperty('having');
  });

  it('o valor perguntado só é exigido na execução', () => {
    const having = [{ ...more, values: [], askOnRun: true }];
    expect(validate({ having })).toEqual({});
    expect(validate({ having }, { forRun: true })).toHaveProperty(['having.0']);
  });

  it('descreve por extenso', () => {
    const having = [more, { key: 'COUNT', operator: 'BETWEEN', values: ['1', '1500'] }];
    expect(describeReportHaving({ ...definition, having }, services)).toEqual([
      'Count of records greater than 10',
      'Count of records between 1 and 1,500',
    ]);
  });
});
