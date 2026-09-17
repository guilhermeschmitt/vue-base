// Formatação/parse de data para exibição em input (tokens "dd/mm/yyyy",
// minúsculos) — separado de src/utils/formatDate.js, que usa tokens
// maiúsculos ("YYYY-MM-DD") e serve para montar querystring de API, não
// para o formato digitável/legível de um EInputDate.
const TOKEN_PATTERN = /yyyy|dd|mm/g;

const ISO_DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

// Normaliza um valor vindo do v-model de EInputDate pra `Date`. Além de
// `Date`, aceita string "yyyy-mm-dd" — formato em que APIs Java serializam
// `LocalDate` — pra quem carrega um registro do back-end e joga o valor cru
// direto no v-model sem converter antes. Parseia os componentes na mão em
// vez de `new Date(str)`: esse construtor interpreta string data-only como
// UTC meia-noite, o que em fusos negativos (ex. Brasil, UTC-3) desloca a
// data um dia pra trás na exibição.
export function coerceToDate(value) {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }

  if (typeof value === 'string' && ISO_DATE_ONLY.test(value)) {
    const [year, month, day] = value.split('-').map(Number);
    return new Date(year, month - 1, day);
  }

  return null;
}

export function formatDisplayDate(date, format = 'dd/mm/yyyy') {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return '';

  const pad = (value) => String(value).padStart(2, '0');

  return format
    .replace(/yyyy/g, String(date.getFullYear()))
    .replace(/mm/g, pad(date.getMonth() + 1))
    .replace(/dd/g, pad(date.getDate()));
}

function getTokenPositions(format) {
  const positions = [];
  let match;

  while ((match = TOKEN_PATTERN.exec(format))) {
    positions.push({ token: match[0], index: match.index });
  }
  TOKEN_PATTERN.lastIndex = 0;

  return positions;
}

function tokenLength(token) {
  return token === 'yyyy' ? 4 : 2;
}

function buildValidDate(dd, mm, yyyy) {
  if (!dd || !mm || !yyyy) return null;

  const parsed = new Date(yyyy, mm - 1, dd);

  // rejeita datas que o construtor "rolou" silenciosamente (ex.: 31/02 -> 03/03)
  if (
    parsed.getFullYear() !== yyyy ||
    parsed.getMonth() !== mm - 1 ||
    parsed.getDate() !== dd
  ) {
    return null;
  }

  return parsed;
}

export function parseDisplayDate(text, format = 'dd/mm/yyyy') {
  if (!text) return null;

  const positions = getTokenPositions(format);
  if (positions.length < 3) return null;

  const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  let regexStr = '';
  let lastIndex = 0;

  positions.forEach(({ token, index }) => {
    regexStr += escapeRegExp(format.slice(lastIndex, index));
    regexStr += token === 'yyyy' ? '(\\d{4})' : '(\\d{1,2})';
    lastIndex = index + token.length;
  });
  regexStr += escapeRegExp(format.slice(lastIndex));

  const match2 = text.trim().match(new RegExp(`^${regexStr}$`));
  if (!match2) return null;

  const values = {};
  positions.forEach(({ token }, i) => {
    values[token] = Number(match2[i + 1]);
  });

  const { dd, mm, yyyy } = values;
  return buildValidDate(dd, mm, yyyy);
}

// Fallback pra texto digitado sem os separadores do dateFormat (ex.: "03031994"
// para "dd/mm/yyyy") — distribui os dígitos crus pelos tokens na ordem em que
// aparecem no format, exigindo a contagem exata de dígitos (2 para dd/mm, 4
// para yyyy); qualquer sobra/falta de dígito já invalida.
export function parseDigitsOnlyDate(text, format = 'dd/mm/yyyy') {
  if (!text) return null;

  const positions = getTokenPositions(format);
  if (positions.length < 3) return null;

  const digits = text.trim().replace(/\D/g, '');
  const expectedLength = positions.reduce((sum, { token }) => sum + tokenLength(token), 0);
  if (digits.length !== expectedLength) return null;

  const values = {};
  let cursor = 0;

  positions.forEach(({ token }) => {
    const length = tokenLength(token);
    values[token] = Number(digits.slice(cursor, cursor + length));
    cursor += length;
  });

  const { dd, mm, yyyy } = values;
  return buildValidDate(dd, mm, yyyy);
}
