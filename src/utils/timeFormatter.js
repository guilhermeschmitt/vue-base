// Formata o horário (HH:mm, no fuso do navegador) de um valor cru da API — um LocalDateTime/Instant
// ISO ou timestamp, qualquer coisa que `new Date(...)` reconheça. Complementa o `dateFormatter`, que
// só formata a parte da data. Devolve `fallback` ("-") quando não há valor (ex.: sessão não
// terminada ainda) ou quando ele não é uma data válida.
export function timeFormatter(value, fallback = '-') {
  if (value == null || value === '') return fallback;

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return fallback;

  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}
