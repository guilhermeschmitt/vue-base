// Formata um número como moeda (locale fixo pt-BR, mesmo padrão do `mode="currency"`
// do EInputNumber). Função pura, sem estado — usada pelo totalizador do ETable.
export function currencyFormatter(value, currency = 'BRL') {
  if (value == null || Number.isNaN(value)) return '';

  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency,
  }).format(value);
}
