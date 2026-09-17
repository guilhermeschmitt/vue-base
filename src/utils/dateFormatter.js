import { coerceToDate, formatDisplayDate } from './dateDisplayFormat';

// Formata um valor de data cru (como costuma vir da API) para exibição, com
// os mesmos tokens minúsculos ("dd/mm/yyyy") do EInputDate/dateDisplayFormat.js
// — por padrão dia/mês/ano. Diferente de coerceToDate (mais restrito, usado
// no v-model do EInputDate), aceita qualquer coisa que `new Date(...)`
// reconheça como fallback (string ISO com hora, timestamp), então também
// serve pra formatar um LocalDateTime/Instant da API, não só um LocalDate.
export function dateFormatter(value, dateFormat = 'dd/mm/yyyy') {
  if (value == null || value === '') return '';

  const date = coerceToDate(value) ?? new Date(value);

  return formatDisplayDate(date, dateFormat);
}
