// Validação de CPF/CNPJ (dígito verificador, não só tamanho — isso já é o
// que `documentFormatter.js` faz). Suporta o novo CNPJ alfanumérico da
// Receita Federal: as 12 primeiras posições podem ser dígito ou letra
// maiúscula, os 2 dígitos verificadores continuam sempre numéricos. Pra
// isso, cada caractere vira um valor numérico via `charCode - 48` (padrão
// oficial da Receita: '0'..'9' → 0..9, 'A'..'Z' → 17..42) antes de aplicar
// o mesmo algoritmo de peso + módulo 11 do CNPJ tradicional — que já é
// exatamente isso quando todos os caracteres são dígitos, então CNPJ
// numérico "antigo" continua validando normalmente.

function clean(value) {
  return String(value ?? '')
    .replace(/[^0-9a-zA-Z]/g, '')
    .toUpperCase();
}

function charValue(char) {
  return char.charCodeAt(0) - 48;
}

function checkDigit(values, weights) {
  const sum = values.reduce((total, value, index) => total + value * weights[index], 0);
  const remainder = sum % 11;
  return remainder < 2 ? 0 : 11 - remainder;
}

const CPF_WEIGHTS_1 = [10, 9, 8, 7, 6, 5, 4, 3, 2];
const CPF_WEIGHTS_2 = [11, 10, 9, 8, 7, 6, 5, 4, 3, 2];

export function isValidCPF(value) {
  const digits = clean(value);

  if (!/^\d{11}$/.test(digits)) return false;
  if (/^(\d)\1{10}$/.test(digits)) return false; // sequência de um só dígito repetido

  const values = digits.split('').map(Number);
  const d1 = checkDigit(values.slice(0, 9), CPF_WEIGHTS_1);
  const d2 = checkDigit([...values.slice(0, 9), d1], CPF_WEIGHTS_2);

  return values[9] === d1 && values[10] === d2;
}

const CNPJ_WEIGHTS_1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
const CNPJ_WEIGHTS_2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];

export function isValidCNPJ(value) {
  const raw = clean(value);

  // 12 posições base (dígito ou letra) + 2 dígitos verificadores numéricos.
  if (!/^[0-9A-Z]{12}\d{2}$/.test(raw)) return false;
  if (/^(.)\1{13}$/.test(raw)) return false; // mesmo caractere repetido em tudo

  const base = raw.slice(0, 12).split('').map(charValue);
  const checkDigits = raw.slice(12).split('').map(Number);

  const d1 = checkDigit(base, CNPJ_WEIGHTS_1);
  const d2 = checkDigit([...base, d1], CNPJ_WEIGHTS_2);

  return checkDigits[0] === d1 && checkDigits[1] === d2;
}

export function isValidDocument(value) {
  return isValidCPF(value) || isValidCNPJ(value);
}
