// Motor de máscara de EInputMask.vue, isolado como funções puras (mais
// fácil de testar sem navegador).
// "9" dígito, "a" letra, "*" alfanumérico, "?" marca o resto como opcional,
// qualquer outro caractere é literal (inserido automaticamente, não digitável).
export function parseMask(mask) {
  const slots = [];
  let optional = false;

  for (const char of String(mask ?? '')) {
    if (char === '?') {
      optional = true;
      continue;
    }

    if (char === '9' || char === 'a' || char === '*') {
      slots.push({ type: 'token', token: char, optional });
    } else {
      slots.push({ type: 'literal', char });
    }
  }

  return slots;
}

function matchesToken(token, char) {
  if (token === '9') return /[0-9]/.test(char);
  if (token === 'a') return /[a-zA-Z]/.test(char);
  if (token === '*') return /[a-zA-Z0-9]/.test(char);
  return false;
}

// Extrai só os caracteres que fazem sentido como entrada do usuário (a
// mesma lista vale pra digitação nova e pra colar/setar valor de fora) —
// os literais da máscara nunca entram aqui, são sempre re-inseridos.
export function extractRawChars(value) {
  return String(value ?? '')
    .split('')
    .filter((char) => /[a-zA-Z0-9]/.test(char));
}

// Distribui os caracteres brutos (em ordem) pelos slots de token da
// máscara, pulando quem não combina com o tipo esperado naquele slot.
export function applyMask(slots, rawChars) {
  const tokenValues = [];
  let rawIndex = 0;

  for (const slot of slots) {
    if (slot.type !== 'token') continue;

    while (rawIndex < rawChars.length && !matchesToken(slot.token, rawChars[rawIndex])) {
      rawIndex += 1;
    }

    if (rawIndex >= rawChars.length) {
      tokenValues.push(null);
      continue;
    }

    tokenValues.push(rawChars[rawIndex]);
    rawIndex += 1;
  }

  return tokenValues;
}

// String exibida: mostra os literais e os tokens já preenchidos, mas para
// no primeiro token vazio (revelação progressiva — sem isso, um campo vazio
// já mostraria os literais/parênteses da máscara por cima do `placeholder`).
export function buildDisplay(slots, tokenValues) {
  const hasAnyValue = tokenValues.some((value) => value !== null && value !== undefined);
  if (!hasAnyValue) return '';

  let display = '';
  let tokenIndex = 0;

  for (const slot of slots) {
    if (slot.type === 'literal') {
      display += slot.char;
      continue;
    }

    const value = tokenValues[tokenIndex];
    tokenIndex += 1;

    if (value === null || value === undefined) break;
    display += value;
  }

  return display;
}

// A máscara está "completa" quando todo token NÃO opcional está preenchido
// (tokens depois de um "?" na máscara são opcionais e não contam).
export function isMaskComplete(slots, tokenValues) {
  let tokenIndex = 0;

  for (const slot of slots) {
    if (slot.type !== 'token') continue;

    const value = tokenValues[tokenIndex];
    tokenIndex += 1;

    if (!slot.optional && (value === null || value === undefined)) return false;
  }

  return true;
}

export function unmaskedValue(tokenValues) {
  return tokenValues.filter((value) => value !== null && value !== undefined).join('');
}

// Preservação de cursor: conta quantos caracteres "reais" (alfanuméricos)
// existem antes do cursor no valor antigo, e acha a posição equivalente no
// valor reformatado — mesma técnica usada em EInputNumber.vue.
export function countMeaningfulBefore(str, pos) {
  return str.slice(0, pos).replace(/[^a-zA-Z0-9]/g, '').length;
}

export function positionForMeaningfulCount(str, count) {
  if (count <= 0) return 0;

  let seen = 0;
  for (let i = 0; i < str.length; i++) {
    if (/[a-zA-Z0-9]/.test(str[i])) {
      seen += 1;
      if (seen === count) return i + 1;
    }
  }

  return str.length;
}
