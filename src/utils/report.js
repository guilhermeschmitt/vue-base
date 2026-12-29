// Regras dos relatórios (contrato em `tarefas/87-94-contrato-api.md` e
// `tarefas/110-113-contrato-api.md`): funções puras, sem API, usadas pelo
// `EReportBuilder`, pelo `EReportResult` e pela tela que os monta. Nenhuma muda o que recebe.
import { formatDateTime, formatLongDate, parseApiDate, toIsoDate } from './dateTimeFormatter';

/** Chave do "contar registros" (COUNT sem campo): a mesma da coluna no resultado. */
export const REPORT_COUNT = 'COUNT';

/** Agrupamentos permitidos numa consulta. */
export const REPORT_MAX_GROUPS = 2;

/** Séries que os tons do `EChart` distinguem; acima disso o resultado vira tabela. */
export const REPORT_MAX_SERIES = 6;

/** Filtros pelo resultado (`having`) permitidos numa consulta. */
export const REPORT_MAX_HAVING = 10;

export const REPORT_AGGREGATIONS = {
  COUNT: 'Count',
  SUM: 'Sum',
  AVG: 'Average',
  MIN: 'Minimum',
  MAX: 'Maximum',
};

export const REPORT_GRANULARITIES = [
  { value: 'DAY', label: 'By day' },
  { value: 'MONTH', label: 'By month' },
  { value: 'YEAR', label: 'By year' },
];

export const REPORT_OUTPUTS = [
  { value: 'TABLE', label: 'Table' },
  { value: 'BAR', label: 'Bars' },
  { value: 'LINE', label: 'Lines' },
  { value: 'PIE', label: 'Pie' },
  { value: 'NUMBER', label: 'Single number' },
];

export const REPORT_PERIODS = [
  { value: 'CURRENT_MONTH', label: 'Current month' },
  { value: 'LAST_30_DAYS', label: 'Last 30 days' },
  { value: 'LAST_3_MONTHS', label: 'Last 3 months' },
  { value: 'LAST_12_MONTHS', label: 'Last 12 months' },
  { value: 'CURRENT_YEAR', label: 'Current year' },
];

export const REPORT_DIRECTIONS = [
  { value: 'ASC', label: 'Ascending' },
  { value: 'DESC', label: 'Descending' },
];

const OPERATOR_LABELS = {
  EQ: 'is',
  NE: 'is not',
  GT: 'greater than',
  GE: 'at least',
  LT: 'less than',
  LE: 'at most',
  BETWEEN: 'between',
  IN: 'is one of',
  NOT_IN: 'is none of',
  CONTAINS: 'contains',
  IS_NULL: 'is empty',
  NOT_NULL: 'is filled',
};

const DATE_OPERATOR_LABELS = { GT: 'after', GE: 'on or after', LT: 'before', LE: 'on or before' };

const OPERATORS_BY_TYPE = {
  TEXT: ['EQ', 'NE', 'CONTAINS', 'IN', 'NOT_IN', 'IS_NULL', 'NOT_NULL'],
  NUMBER: ['EQ', 'NE', 'GT', 'GE', 'LT', 'LE', 'BETWEEN', 'IN', 'NOT_IN', 'IS_NULL', 'NOT_NULL'],
  DATE: ['EQ', 'NE', 'GT', 'GE', 'LT', 'LE', 'BETWEEN', 'IS_NULL', 'NOT_NULL'],
  DATETIME: ['EQ', 'NE', 'GT', 'GE', 'LT', 'LE', 'BETWEEN', 'IS_NULL', 'NOT_NULL'],
  BOOLEAN: ['EQ', 'IS_NULL', 'NOT_NULL'],
  ENUM: ['EQ', 'NE', 'IN', 'NOT_IN', 'IS_NULL', 'NOT_NULL'],
};

// O resultado agrupado se compara por ordem e igualdade: sem lista, texto nem "vazio".
const HAVING_OPERATORS = ['EQ', 'NE', 'GT', 'GE', 'LT', 'LE', 'BETWEEN'];

export const isDateType = (type) => type === 'DATE' || type === 'DATETIME';
export const isListOperator = (operator) => operator === 'IN' || operator === 'NOT_IN';
export const isUnaryOperator = (operator) => operator === 'IS_NULL' || operator === 'NOT_NULL';

/** Operadores do tipo do campo, como opções de `ESelect`. */
export function reportOperators(type) {
  return (OPERATORS_BY_TYPE[type] ?? []).map((value) => ({
    value,
    label: (isDateType(type) && DATE_OPERATOR_LABELS[value]) || OPERATOR_LABELS[value],
  }));
}

export function reportSubject(catalog, key) {
  return catalog?.subjects?.find((subject) => subject.key === key) ?? null;
}

export function reportField(subject, key) {
  return subject?.fields?.find((field) => field.key === key) ?? null;
}

/** Definição vazia (consulta nova). */
export function createReportDefinition(subject = null) {
  return {
    subject,
    groupBy: [],
    values: [],
    columns: [],
    filters: [],
    having: [],
    sort: [],
    output: 'TABLE',
    defaultPeriod: 'CURRENT_MONTH',
  };
}

/** Chave da coluna de um valor: `COUNT` (registros) ou `<FUNÇÃO>:<campo>`. */
export function reportValueKey(value) {
  return value.field ? `${value.aggregation}:${value.field}` : REPORT_COUNT;
}

export function reportValueLabel(value, subject) {
  if (!value.field) return 'Count of records';
  const field = reportField(subject, value.field);
  return `${REPORT_AGGREGATIONS[value.aggregation] ?? value.aggregation} of ${field?.label ?? value.field}`;
}

/**
 * A coluna de valor `key` vista como um campo (`{ key, label, type }`), pra filtrar pelo resultado: contagem, soma e
 * média são número; `MIN` e `MAX` têm o tipo do campo. `null` se o campo saiu do catálogo.
 */
export function reportHavingField(key, subject) {
  const [aggregation, name] = key.split(':');
  const field = name ? reportField(subject, name) : null;
  if (name && !field) return null;
  const type = aggregation === 'MIN' || aggregation === 'MAX' ? field.type : 'NUMBER';
  return { key, label: reportValueLabel({ aggregation, field: name }, subject), type };
}

/** Operadores de um filtro pelo resultado, conforme o tipo do valor, como opções de `ESelect`. */
export function reportHavingOperators(type) {
  return reportOperators(type).filter((option) => HAVING_OPERATORS.includes(option.value));
}

/** Colunas que o resultado terá (`{ key, label }`) — são as opções de ordenação. */
export function reportColumns(definition, subject) {
  const label = (key) => reportField(subject, key)?.label ?? key;
  if (definition.columns?.length) return definition.columns.map((key) => ({ key, label: label(key) }));
  return [
    ...(definition.groupBy ?? []).map((group) => ({ key: group.field, label: label(group.field) })),
    ...(definition.values ?? []).map((value) => ({
      key: reportValueKey(value),
      label: reportValueLabel(value, subject),
    })),
  ];
}

/**
 * Tira o que perdeu o sentido (ordenação por coluna removida; filtro de resultado de um valor removido, ou todos sem
 * agrupamento) e força tabela na listagem de registros.
 */
export function normalizeReportDefinition(definition, subject) {
  const keys = new Set(reportColumns(definition, subject).map((column) => column.key));
  const valueKeys = new Set(definition.groupBy?.length ? (definition.values ?? []).map(reportValueKey) : []);
  return {
    ...definition,
    having: (definition.having ?? []).filter((item) => valueKeys.has(item.key)),
    sort: (definition.sort ?? []).filter((item) => keys.has(item.key)),
    output: definition.columns?.length ? 'TABLE' : definition.output,
  };
}

const filled = (value) => value !== null && value !== undefined && String(value).trim() !== '';

function filterValuesError(filter) {
  const values = filter.values ?? [];
  if (isUnaryOperator(filter.operator)) return '';
  if (filter.operator === 'BETWEEN') {
    return values.length === 2 && values.every(filled) ? '' : 'Fill both values.';
  }
  return values.length && values.every(filled) ? '' : 'Fill the value.';
}

/**
 * Valida a definição contra o catálogo. Devolve `{ chave: mensagem }` (vazio = válida); chaves: `subject`, `groupBy`,
 * `values`, `columns`, `filters.<índice>`, `having`, `having.<índice>`, `sort`, `output`, `defaultPeriod`. Filtro
 * `askOnRun` (inclusive o de resultado) pode ficar sem valor, menos com `forRun` (antes de executar, com os valores já
 * preenchidos).
 */
export function validateReportDefinition(definition, catalog, { forRun = false } = {}) {
  const subject = reportSubject(catalog, definition?.subject);
  if (!subject) return { subject: 'Choose a subject.' };

  const errors = {};
  const groupBy = definition.groupBy ?? [];
  const values = definition.values ?? [];
  const columns = definition.columns ?? [];
  const field = (key) => reportField(subject, key);

  if (groupBy.length > REPORT_MAX_GROUPS) errors.groupBy = `Group by at most ${REPORT_MAX_GROUPS} fields.`;
  else if (groupBy.some((group) => !field(group.field)?.groupable))
    errors.groupBy = 'Remove the fields that cannot be grouped.';
  else if (groupBy.some((group) => isDateType(field(group.field).type) && !group.granularity))
    errors.groupBy = 'Choose how to group the dates.';

  if (!values.length && !columns.length) errors.values = 'Add at least one value or column.';
  else if (values.length && columns.length) errors.values = 'Use either values or columns, not both.';
  else if (values.some((value) => value.field && !field(value.field)?.aggregations?.includes(value.aggregation)))
    errors.values = 'Remove the values that are no longer available.';
  else if (values.some((value) => !value.field && value.aggregation !== REPORT_COUNT))
    errors.values = 'Choose a field for this function.';

  if (columns.some((key) => !field(key))) errors.columns = 'Remove the columns that are no longer available.';
  if (columns.length && groupBy.length) errors.groupBy = 'A list of records cannot be grouped.';

  (definition.filters ?? []).forEach((filter, index) => {
    const target = field(filter.field);
    let message = '';
    if (!target?.filterable) message = 'This field is no longer available.';
    else if (!OPERATORS_BY_TYPE[target.type]?.includes(filter.operator)) message = 'Choose a condition.';
    else if (forRun || !filter.askOnRun) message = filterValuesError(filter);
    if (message) errors[`filters.${index}`] = message;
  });

  const having = definition.having ?? [];
  const valueKeys = new Set(values.map(reportValueKey));
  if (having.length > REPORT_MAX_HAVING) errors.having = `Use at most ${REPORT_MAX_HAVING} result filters.`;
  having.forEach((item, index) => {
    const target = valueKeys.has(item.key) ? reportHavingField(item.key, subject) : null;
    let message = '';
    if (!groupBy.length) message = 'Result filters need a field to group by.';
    else if (!valueKeys.has(item.key)) message = 'This value is no longer in the report.';
    else if (!target) message = 'This value is no longer available.';
    else if (!reportHavingOperators(target.type).some((option) => option.value === item.operator))
      message = 'Choose a condition.';
    else if (forRun || !item.askOnRun) message = filterValuesError(item);
    if (message) errors[`having.${index}`] = message;
  });

  const keys = new Set(reportColumns(definition, subject).map((column) => column.key));
  if ((definition.sort ?? []).some((item) => !keys.has(item.key))) errors.sort = 'Sort only by columns of the result.';

  if (!REPORT_OUTPUTS.some((output) => output.value === definition.output)) errors.output = 'Choose an output.';
  else if (columns.length && definition.output !== 'TABLE') errors.output = 'A list of records can only be a table.';
  else if (definition.output === 'NUMBER' && (values.length !== 1 || groupBy.length))
    errors.output = 'A single number needs exactly one value and no grouping.';
  else if (['BAR', 'LINE', 'PIE'].includes(definition.output) && !groupBy.length)
    errors.output = 'A chart needs a field to group by.';

  if (!REPORT_PERIODS.some((period) => period.value === definition.defaultPeriod))
    errors.defaultPeriod = 'Choose a period.';

  return errors;
}

/**
 * `defaultPeriod` → `{ from, to }` (`YYYY-MM-DD`, pontas inclusivas), sempre terminando em `today`. "Últimos N meses"
 * são meses do calendário contando o atual: em 15/09, 3 meses = 01/07 a 15/09.
 */
export function resolveReportPeriod(defaultPeriod, today) {
  const year = today.getFullYear();
  const month = today.getMonth();
  const starts = {
    CURRENT_MONTH: () => new Date(year, month, 1),
    LAST_30_DAYS: () => new Date(year, month, today.getDate() - 29),
    LAST_3_MONTHS: () => new Date(year, month - 2, 1),
    LAST_12_MONTHS: () => new Date(year, month - 11, 1),
    CURRENT_YEAR: () => new Date(year, 0, 1),
  };
  const start = starts[defaultPeriod] ?? starts.CURRENT_MONTH;
  return { from: toIsoDate(start()), to: toIsoDate(today) };
}

const numberText = (value) => Number(value).toLocaleString('en-US', { maximumFractionDigits: 2 });
const UNIT_SUFFIX = { MINUTES: ' min', HOURS: ' h', DAYS: ' d' };
const MONTH_FORMAT = new Intl.DateTimeFormat('en-US', { month: 'short', year: 'numeric' });

/** Texto de um valor do resultado; `column` é a coluna do resultado e `field` o campo do catálogo (rótulos de enum). */
export function formatReportValue(value, column, field) {
  if (value === null || value === undefined || value === '') return '—';
  if (column.type === 'BOOLEAN') return value === true || value === 'true' ? 'Yes' : 'No';
  if (column.type === 'ENUM') return field?.options?.find((option) => option.value === value)?.label ?? String(value);
  if (column.type === 'NUMBER') return `${numberText(value)}${UNIT_SUFFIX[column.unit] ?? ''}`;
  if (isDateType(column.type)) {
    if (column.granularity === 'YEAR') return String(value);
    if (column.granularity === 'MONTH') return MONTH_FORMAT.format(parseApiDate(`${value}-01`));
    if (column.type === 'DATETIME' && !column.granularity) return formatDateTime(value);
    return formatLongDate(value);
  }
  return String(value);
}

/** Campo do catálogo de uma coluna do resultado (a chave de um valor é `<FUNÇÃO>:<campo>`). */
function columnField(column, subject) {
  return reportField(subject, column.key.includes(':') ? column.key.split(':')[1] : column.key);
}

/** Cabeçalhos e linhas prontos pra `ETable`. */
export function buildReportTable(result, subject) {
  const columns = result?.columns ?? [];
  return {
    headers: columns.map((column, index) => ({ field: `c${index}`, label: column.label })),
    rows: (result?.rows ?? []).map((row, id) => ({
      id,
      ...Object.fromEntries(
        columns.map((column, index) => [
          `c${index}`,
          formatReportValue(row[index], column, columnField(column, subject)),
        ]),
      ),
    })),
  };
}

const isAdditive = (column) => column.key === REPORT_COUNT || /^(SUM|COUNT):/.test(column.key);

/**
 * Séries do `EChart`: o primeiro agrupamento é o eixo X e o segundo (se houver) vira série. Devolve
 * `{ labels, datasets, stacked, unit }` ou `{ reason }` quando o resultado não cabe num gráfico.
 */
export function buildReportChart(result, subject) {
  const columns = result?.columns ?? [];
  const indexed = columns.map((column, index) => ({ column, index }));
  const groups = indexed.filter(({ column }) => column.role === 'GROUP');
  const values = indexed.filter(({ column }) => column.role === 'VALUE' && column.type === 'NUMBER');
  if (!groups.length || !values.length) return { reason: 'This result cannot be drawn as a chart.' };

  const [axis, split] = groups;
  const rows = result.rows ?? [];
  const xKeys = [...new Set(rows.map((row) => row[axis.index]))];
  const seriesKeys = split ? [...new Set(rows.map((row) => row[split.index]))] : [null];
  const count = seriesKeys.length * values.length;
  if (count > REPORT_MAX_SERIES)
    return { reason: `${count} series are too many to tell apart in a chart (at most ${REPORT_MAX_SERIES}).` };

  const text = (value, { column }) => formatReportValue(value, column, columnField(column, subject));
  const datasets = seriesKeys.flatMap((seriesKey) =>
    values.map((value) => {
      const byX = new Map(
        rows
          .filter((row) => !split || row[split.index] === seriesKey)
          .map((row) => [row[axis.index], row[value.index]]),
      );
      let name = split ? text(seriesKey, split) : value.column.label;
      // "Yes"/"No" sozinhos não dizem do que se trata: a série leva o nome do campo.
      if (split?.column.type === 'BOOLEAN') name = `${split.column.label}: ${name}`;
      return {
        label: split && values.length > 1 ? `${name} · ${value.column.label}` : name,
        // Combinação sem linha: zero numa contagem ou soma, sem valor nas demais.
        data: xKeys.map((x) => (byX.has(x) ? byX.get(x) : isAdditive(value.column) ? 0 : null)),
      };
    }),
  );

  const units = new Set(values.map(({ column }) => column.unit ?? null));
  return {
    labels: xKeys.map((x) => text(x, axis)),
    datasets,
    stacked: !!split && values.length === 1 && isAdditive(values[0].column),
    split: !!split,
    unit: units.size === 1 ? [...units][0] : null,
  };
}

/** Texto do período executado, com o campo de data do assunto a que ele se aplica. */
export function reportPeriodText(period, subject) {
  if (!period?.from || !period?.to) return '';
  const field = reportField(subject, subject?.periodField)?.label;
  return `Period${field ? ` (${field})` : ''}: ${formatLongDate(period.from)} – ${formatLongDate(period.to)}`;
}

/** Uma condição por extenso: `<rótulo> <condição> <valores>`. */
function conditionText({ operator, values }, label, field, type) {
  const condition = reportOperators(type).find((option) => option.value === operator)?.label;
  const text = `${label} ${condition ?? operator}`;
  if (isUnaryOperator(operator)) return text;
  const shownValues = (values ?? []).map((value) => {
    // Valor sem hora num campo data e hora vale o dia inteiro: não inventa "00:00".
    const shown = type === 'DATETIME' && !String(value).includes('T') ? 'DATE' : type;
    return type === 'NUMBER' ? numberText(value) : formatReportValue(value, { type: shown }, field);
  });
  return `${text} ${shownValues.join(operator === 'BETWEEN' ? ' and ' : ', ')}`;
}

/** Os filtros da definição por extenso, um texto por filtro (ex.: `Status is not Cancelled`). */
export function describeReportFilters(definition, subject) {
  return (definition?.filters ?? []).map((filter) => {
    const field = reportField(subject, filter.field);
    return conditionText(filter, field?.label ?? filter.field, field, field?.type ?? 'TEXT');
  });
}

/** Os filtros pelo resultado por extenso (ex.: `Count of records greater than 10`). */
export function describeReportHaving(definition, subject) {
  return (definition?.having ?? []).map((item) => {
    const field = reportHavingField(item.key, subject);
    return conditionText(item, field?.label ?? item.key, field, field?.type ?? 'NUMBER');
  });
}

/** Fatias mostradas pela pizza antes de juntar o resto em "Others". */
export const REPORT_MAX_SLICES = 5;

const SLICE_TONES = ['primary', 'warning', 'info', 'success', 'danger'];

/**
 * Pizza do `EChart`: só com um agrupamento e um valor de contagem ou soma, sem negativos. Devolve
 * `{ labels, datasets, unit }`, da maior fatia para a menor, com as que passam de `REPORT_MAX_SLICES` somadas em
 * "Others", ou `{ reason }` quando o resultado não cabe numa pizza. Fatia zerada não entra.
 */
export function buildReportPie(result, subject) {
  const columns = result?.columns ?? [];
  const indexed = columns.map((column, index) => ({ column, index }));
  const groups = indexed.filter(({ column }) => column.role === 'GROUP');
  const values = indexed.filter(({ column }) => column.role === 'VALUE');
  if (!groups.length || !values.length) return { reason: 'This result cannot be drawn as a chart.' };
  if (groups.length > 1) return { reason: 'A pie takes a single grouping.' };
  if (values.length > 1) return { reason: 'A pie takes a single value.' };

  const [group] = groups;
  const [value] = values;
  if (value.column.type !== 'NUMBER' || !isAdditive(value.column))
    return { reason: 'A pie only works with a count or a sum.' };

  const rows = (result.rows ?? []).map((row) => ({ key: row[group.index], amount: Number(row[value.index] ?? 0) }));
  if (rows.some((row) => row.amount < 0)) return { reason: 'A pie cannot show negative values.' };
  const sorted = rows.filter((row) => row.amount > 0).sort((a, b) => b.amount - a.amount);
  if (!sorted.length) return { reason: 'There is nothing above zero to slice.' };

  const field = columnField(group.column, subject);
  const shown = sorted.slice(0, REPORT_MAX_SLICES);
  const rest = sorted.slice(REPORT_MAX_SLICES);
  const labels = shown.map((row) => formatReportValue(row.key, group.column, field));
  const data = shown.map((row) => row.amount);
  const tones = SLICE_TONES.slice(0, shown.length);
  if (rest.length) {
    labels.push('Others');
    data.push(rest.reduce((total, row) => total + row.amount, 0));
    tones.push('neutral');
  }

  return { labels, datasets: [{ label: value.column.label, data, tones }], unit: value.column.unit ?? null };
}

/** Formatador do eixo do gráfico pra uma unidade do catálogo. */
export function formatReportNumber(value, unit) {
  return value === null || value === undefined ? '—' : `${numberText(value)}${UNIT_SUFFIX[unit] ?? ''}`;
}
