import { parseApiDate, toIsoDate } from '../../utils/dateTimeFormatter';
import {
  isUnaryOperator,
  reportField,
  reportHavingField,
  reportHavingOperators,
  reportOperators,
  reportSubject,
  resolveReportPeriod,
} from '../../utils/report';

/** Regras puras das telas de relatórios. O montador e o resultado são da vue-base. */

/** Rota que abre um relatório: pelo `id` (salvo) ou pela `key` (padrão). `names` = os nomes de rota do produto. */
export function reportRoute(report, names) {
  return report.id
    ? { name: names.view, params: { reportId: report.id } }
    : { name: names.standard, params: { key: report.key } };
}

/** Quem vê um relatório salvo, do ponto de vista do dono. */
export function visibilityText(report) {
  if (report.visibility === 'COMPANY') return 'Everyone at the company';
  const people = report.sharedWith?.length ?? 0;
  if (!people) return 'Private · only you can see it';
  return `Shared with ${people} ${people === 1 ? 'person' : 'people'}`;
}

/** Linha de apoio de um relatório na lista (`group` = `standard`, `mine` ou `shared`). */
export function reportMeta(report, group, catalog) {
  if (group === 'mine') return visibilityText(report);
  const subject = reportSubject(catalog, report.definition?.subject)?.label ?? '';
  if (group === 'standard') return subject;
  return [report.ownerName && `By ${report.ownerName}`, subject].filter(Boolean).join(' · ');
}

/** `[início, fim]` do `EInputDate` para o período padrão da definição. */
export function periodDates(defaultPeriod, today) {
  const { from, to } = resolveReportPeriod(defaultPeriod, today);
  return [parseApiDate(from), parseApiDate(to)];
}

/** `{ from, to }` da API, ou `null` enquanto o intervalo está incompleto. */
export function periodBody(dates) {
  const [from, to] = dates ?? [];
  return from && to ? { from: toIsoDate(from), to: toIsoDate(to) } : null;
}

/** Chave da resposta de um filtro: muda (e descarta a resposta) quando o campo ou a condição mudam. */
export function answerKey(filter, index) {
  return `${index}:${filter.field}:${filter.operator}`;
}

/** A dos filtros pelo resultado leva prefixo, pra não colidir com a de um filtro. */
export function havingAnswerKey(item, index) {
  return `having:${index}:${item.key}:${item.operator}`;
}

const ANSWER_KEYS = { filters: answerKey, having: havingAnswerKey };

/**
 * Condições cujo valor é pedido na hora de executar, dos filtros e depois dos filtros pelo resultado (as sem valor,
 * `IS_NULL`/`NOT_NULL`, não perguntam nada): `{ zone, filter, index, key, errorKey }`, com `errorKey` sendo a chave do
 * erro em `validateReportDefinition`.
 */
export function askedFilters(definition) {
  return Object.entries(ANSWER_KEYS).flatMap(([zone, keyOf]) =>
    (definition?.[zone] ?? [])
      .map((filter, index) => ({ zone, filter, index, key: keyOf(filter, index), errorKey: `${zone}.${index}` }))
      .filter(({ filter }) => filter.askOnRun && !isUnaryOperator(filter.operator)),
  );
}

/**
 * As perguntas prontas pra um `EReportFilterValue` cada: `askedFilters` com `field` e `label`. Fica de fora a de um
 * campo que saiu do catálogo.
 */
export function askedQuestions(definition, subject) {
  return askedFilters(definition)
    .map((item) => {
      const having = item.zone === 'having';
      const field = having ? reportHavingField(item.filter.key, subject) : reportField(subject, item.filter.field);
      if (!field) return null;
      const operators = having ? reportHavingOperators(field.type) : reportOperators(field.type);
      const operator = operators.find((option) => option.value === item.filter.operator);
      return { ...item, field, label: `${field.label} ${operator?.label ?? ''}`.trim() };
    })
    .filter(Boolean);
}

/** A definição que vai para a execução: as respostas entram no lugar dos valores gravados. */
export function withAnswers(definition, answers) {
  const answered = (zone) =>
    (definition[zone] ?? []).map((item, index) =>
      item.askOnRun ? { ...item, values: answers[ANSWER_KEYS[zone](item, index)] ?? item.values ?? [] } : item,
    );
  return { ...definition, filters: answered('filters'), having: answered('having') };
}

/** Algo que muda os dados mudou? A forma de mostrar e o período padrão não pedem nova execução. */
export function queryChanged(ran, current) {
  const query = ({ subject, groupBy, values, columns, filters, having, sort }) =>
    JSON.stringify([subject, groupBy, values, columns, filters, having ?? [], sort]);
  return query(ran) !== query(current);
}

export function reportFileName(name, extension) {
  const safe = (name ?? '')
    .replace(/[\\/:*?"<>|]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return `${safe || 'report'}.${extension}`;
}
