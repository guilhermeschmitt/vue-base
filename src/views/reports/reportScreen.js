import { parseApiDate, toIsoDate } from '../../utils/dateTimeFormatter';
import { reportSubject, resolveReportPeriod } from '../../utils/report';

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

/** Filtros cujo valor é pedido na hora de executar (os sem valor, `IS_NULL`/`NOT_NULL`, não perguntam nada). */
export function askedFilters(definition) {
  return (definition?.filters ?? [])
    .map((filter, index) => ({ filter, index, key: answerKey(filter, index) }))
    .filter(({ filter }) => filter.askOnRun && !['IS_NULL', 'NOT_NULL'].includes(filter.operator));
}

/** A definição que vai para a execução: as respostas entram no lugar dos valores gravados. */
export function withAnswers(definition, answers) {
  return {
    ...definition,
    filters: (definition.filters ?? []).map((filter, index) =>
      filter.askOnRun ? { ...filter, values: answers[answerKey(filter, index)] ?? filter.values ?? [] } : filter,
    ),
  };
}

/** Algo que muda os dados mudou? A forma de mostrar e o período padrão não pedem nova execução. */
export function queryChanged(ran, current) {
  const query = ({ subject, groupBy, values, columns, filters, sort }) =>
    JSON.stringify([subject, groupBy, values, columns, filters, sort]);
  return query(ran) !== query(current);
}

export function reportFileName(name, extension) {
  const safe = (name ?? '')
    .replace(/[\\/:*?"<>|]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return `${safe || 'report'}.${extension}`;
}
