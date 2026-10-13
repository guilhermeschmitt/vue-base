import { coerceToDate, formatDisplayDate } from './dateDisplayFormat';

// Formatação de datas, horas e durações pra exibição — o lugar único pra isso nas telas (não recriar
// `formatDate`/`parseDate`/`isoDate` em cada módulo da app). Textos em inglês (mês "Sep", como o resto da
// UI); `dateDisplayFormat.js` continua sendo o formato digitável do EInputDate e `formatDate.js` o da
// querystring da API.
//
// Toda função aceita o valor cru da API — `LocalDate` ("2026-09-26"), `LocalDateTime` ("2026-09-26T13:17:44")
// ou `Instant` ("...Z") — ou um `Date`, e devolve "" (ou o `fallback`) sem valor.

// Mês abreviado do en-US ("Sep"); o en-GB escreveria "Sept".
const MONTH = new Intl.DateTimeFormat('en-US', { month: 'short' });
const WEEKDAY = new Intl.DateTimeFormat('en-US', { weekday: 'short' });
const WEEKDAY_DATE = new Intl.DateTimeFormat('en-US', { weekday: 'long', day: 'numeric', month: 'long' });
const WEEKDAY_DATE_YEAR = new Intl.DateTimeFormat('en-US', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

const pad = (value) => String(value).padStart(2, '0');

/**
 * Valor da API → `Date` (ou `null`). `LocalDate` vira meia-noite **local** — `new Date("2026-09-26")` seria
 * meia-noite UTC, o dia anterior no Brasil. `LocalDateTime` (sem fuso) é lido como hora local; `Instant` no
 * fuso do navegador.
 */
export function parseApiDate(value) {
  if (value == null || value === '') return null;
  const date = coerceToDate(value) ?? new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Data por tokens (`"dd/mm/yyyy"` por padrão, os mesmos do EInputDate): `"26/09/2026"`. */
export function dateFormatter(value, dateFormat = 'dd/mm/yyyy') {
  const date = parseApiDate(value);
  return date ? formatDisplayDate(date, dateFormat) : '';
}

/** Hora `HH:mm` no fuso do navegador: `"13:17"`; sem valor (ou inválido), o `fallback`. */
export function timeFormatter(value, fallback = '-') {
  const date = parseApiDate(value);
  return date ? `${pad(date.getHours())}:${pad(date.getMinutes())}` : fallback;
}

/** `"26 Sep"`, com o ano só quando não é o do `today` (`"13 Oct 2027"`) — pra cards e listas compactas. */
export function formatShortDate(value, today = new Date()) {
  const date = parseApiDate(value);
  if (!date) return '';
  const dayMonth = `${date.getDate()} ${MONTH.format(date)}`;
  return date.getFullYear() === today.getFullYear() ? dayMonth : `${dayMonth} ${date.getFullYear()}`;
}

/**
 * Intervalo de dias (fim inclusivo), sem repetir o que é igual: `"26 Sep"` (um dia), `"26–30 Sep"`, `"26 Sep – 2 Oct"`;
 * o ano só quando não é o do `today` (`"28 Dec 2026 – 3 Jan 2027"`).
 */
export function formatDateRange(start, end, today = new Date()) {
  const from = parseApiDate(start);
  const to = parseApiDate(end) ?? from;
  if (!from) return '';
  if (toIsoDate(from) === toIsoDate(to)) return formatShortDate(from, today);
  const sameYear = from.getFullYear() === to.getFullYear();
  const year = sameYear && to.getFullYear() === today.getFullYear() ? '' : ` ${to.getFullYear()}`;
  if (sameYear && from.getMonth() === to.getMonth())
    return `${from.getDate()}–${to.getDate()} ${MONTH.format(to)}${year}`;
  const fromText = sameYear ? `${from.getDate()} ${MONTH.format(from)}` : formatLongDate(from);
  return `${fromText} – ${to.getDate()} ${MONTH.format(to)}${year}`;
}

/** `"26 Sep 2026"`. */
export function formatLongDate(value) {
  const date = parseApiDate(value);
  return date ? `${date.getDate()} ${MONTH.format(date)} ${date.getFullYear()}` : '';
}

/** `"26 Sep 2026, 13:17"`. */
export function formatDateTime(value) {
  const date = parseApiDate(value);
  return date ? `${formatLongDate(date)}, ${timeFormatter(date)}` : '';
}

/** `"Monday, September 29"` — o "hoje" por extenso de um cabeçalho. */
export function formatWeekdayDate(value) {
  const date = parseApiDate(value);
  return date ? WEEKDAY_DATE.format(date) : '';
}

/** Partes de uma data pra montar um bloco de calendário: `{ weekday: "Wed", day: 14, month: "Oct", year: 2026 }` (ou `null`). */
export function formatDateParts(value) {
  const date = parseApiDate(value);
  if (!date) return null;
  return { weekday: WEEKDAY.format(date), day: date.getDate(), month: MONTH.format(date), year: date.getFullYear() };
}

/**
 * Cabeçalho de dia de uma lista cronológica: `"Today"`, `"Yesterday"`, senão `"Monday, September 28"` (com o ano
 * quando não é o do `today`: `"Friday, December 31, 2027"`).
 */
export function formatRelativeDay(value, today = new Date()) {
  const date = parseApiDate(value);
  if (!date) return '';
  const day = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const base = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const diff = Math.round((base - day) / 86_400_000);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Yesterday';
  return date.getFullYear() === today.getFullYear()
    ? WEEKDAY_DATE.format(date)
    : WEEKDAY_DATE_YEAR.format(date);
}

/**
 * Quando algo aconteceu, curto, pra feeds/notificações: `"Just now"`, `"5 min ago"`, `"3 h ago"` (mesmo dia),
 * `"Yesterday 18:03"`, depois `"26 Sep"` (com o ano quando não é o do `now`).
 */
export function formatTimeAgo(value, now = new Date()) {
  const date = parseApiDate(value);
  if (!date) return '';
  const minutes = Math.floor((now - date) / 60_000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} min ago`;
  const day = formatRelativeDay(date, now);
  if (day === 'Today') return `${Math.floor(minutes / 60)} h ago`;
  if (day === 'Yesterday') return `Yesterday ${timeFormatter(date)}`;
  return formatShortDate(date, now);
}

/** `"2026-09-26"` na hora local — atributo `datetime` de `<time>` e `LocalDate` pra API. */
export function toIsoDate(value) {
  const date = parseApiDate(value);
  return date ? `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` : '';
}

/** `"2026-09-26T13:17"` na hora local — atributo `datetime` de `<time>`. */
export function toIsoDateTime(value) {
  const date = parseApiDate(value);
  return date ? `${toIsoDate(date)}T${timeFormatter(date)}` : '';
}

/** Minutos → `"2h 30m"`, `"45m"`, `"2h"`, `"0m"` (tempo previsto, estimativas). */
export function formatMinutes(minutes) {
  const total = Math.max(0, Math.round(minutes || 0));
  const hours = Math.floor(total / 60);
  const rest = total % 60;
  if (!hours) return `${rest}m`;
  return rest ? `${hours}h ${rest}m` : `${hours}h`;
}

/** Segundos → `"1h 12m"`; abaixo de uma hora mostra os segundos (`"12m 5s"`), abaixo de um minuto só eles (`"5s"`); zero = `"0m"`. */
export function formatSeconds(seconds) {
  const total = Math.max(0, Math.floor(seconds || 0));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  if (hours) return minutes ? `${hours}h ${minutes}m` : `${hours}h`;
  const rest = total % 60;
  if (!minutes) return rest ? `${rest}s` : '0m';
  return rest ? `${minutes}m ${rest}s` : `${minutes}m`;
}

/**
 * Tempo decorrido em escala grossa, pra "há quanto tempo": `"just now"` (menos de 1 min), `"12m"`, `"1h 12m"`, `"2d 4h"`
 * (a partir de um dia, sem os minutos).
 */
export function formatElapsed(seconds) {
  const total = Math.max(0, Math.floor(seconds || 0));
  if (total < 60) return 'just now';
  const days = Math.floor(total / 86_400);
  const hours = Math.floor((total % 86_400) / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  if (days) return hours ? `${days}d ${hours}h` : `${days}d`;
  if (hours) return minutes ? `${hours}h ${minutes}m` : `${hours}h`;
  return `${minutes}m`;
}

/** Segundos → mostrador `"1:12:05"`, sempre com as horas (a largura não pula enquanto corre). */
export function formatClock(seconds) {
  const total = Math.max(0, Math.floor(seconds || 0));
  return `${Math.floor(total / 3600)}:${pad(Math.floor((total % 3600) / 60))}:${pad(total % 60)}`;
}

/** Segundos → duração ISO 8601 (`"PT1H12M5S"`), pro `datetime` de um `<time>` que mostra uma duração. */
export function toIsoDuration(seconds) {
  const total = Math.max(0, Math.floor(seconds || 0));
  return `PT${Math.floor(total / 3600)}H${Math.floor((total % 3600) / 60)}M${total % 60}S`;
}
