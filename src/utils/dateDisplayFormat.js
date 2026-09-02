// Formatação/parse de data para exibição em input (tokens "dd/mm/yyyy",
// minúsculos) — separado de src/utils/formatDate.js, que usa tokens
// maiúsculos ("YYYY-MM-DD") e serve para montar querystring de API, não
// para o formato digitável/legível de um EInputDate.
const TOKEN_PATTERN = /yyyy|dd|mm/g;

export function formatDisplayDate(date, format = 'dd/mm/yyyy') {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return '';

  const pad = (value) => String(value).padStart(2, '0');

  return format
    .replace(/yyyy/g, String(date.getFullYear()))
    .replace(/mm/g, pad(date.getMonth() + 1))
    .replace(/dd/g, pad(date.getDate()));
}

export function parseDisplayDate(text, format = 'dd/mm/yyyy') {
  if (!text) return null;

  const positions = [];
  let match;

  while ((match = TOKEN_PATTERN.exec(format))) {
    positions.push({ token: match[0], index: match.index });
  }
  TOKEN_PATTERN.lastIndex = 0;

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
