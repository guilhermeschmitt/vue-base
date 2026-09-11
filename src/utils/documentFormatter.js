// Formata CPF (000.000.000-00) ou CNPJ (00.000.000/0000-00 — mesma máscara
// do novo CNPJ alfanumérico da Receita Federal, que só passou a aceitar
// letras nas primeiras 12 posições, a pontuação continua igual). Função
// pura, sem estado.
export function documentFormatter(value) {
  if (value == null) return value;

  const clean = String(value).replace(/[^0-9a-zA-Z]/g, '');

  if (clean.length === 11) {
    return clean.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, '$1.$2.$3-$4');
  }

  if (clean.length === 14) {
    return clean.replace(/^(.{2})(.{3})(.{3})(.{4})(.{2})$/, '$1.$2.$3/$4-$5');
  }

  return value;
}
