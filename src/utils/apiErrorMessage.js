/**
 * Mensagem de negócio de um erro da API (`ErrorResponse` da java-base, status 4xx) pronta pra um toast; sem ela
 * (rede, 500, erro que não veio da API), devolve `fallback`. A API manda "<erro genérico>: <detalhe>" e só o
 * detalhe interessa. Aceita o erro do axios ou só o corpo da resposta (o que o `CrudService` rejeita).
 */
export function apiErrorMessage(error, fallback) {
  const body = error?.response ? error.response.data : error;
  if (!(body?.status >= 400 && body.status < 500) || !body.message) return fallback;

  const detail = body.message.split(': ').slice(-1)[0];
  return detail.charAt(0).toUpperCase() + detail.slice(1) + (/[.!?]$/.test(detail) ? '' : '.');
}
