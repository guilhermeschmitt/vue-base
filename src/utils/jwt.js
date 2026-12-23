/**
 * `decodeJwtPayload(token)` — decodifica só o *payload* (segunda parte) de
 * um JWT, sem validar assinatura nem vencimento — não é o papel do cliente
 * validar um JWT de verdade, isso é sempre responsabilidade do backend a
 * cada requisição (ver interceptor em `HttpRequest.js`). Serve só pra ler
 * claims (ex.: `role`) pra decidir o que mostrar na UI (menu, botões,
 * guards de rota) — uma leitura otimista, nunca a fonte de autorização real.
 *
 * Volta `null` pra qualquer token ausente/malformado, em vez de lançar —
 * quem chama não precisa de try/catch.
 */
export function decodeJwtPayload(token) {
  if (typeof token !== 'string') return null;

  const [, payload] = token.split('.');
  if (!payload) return null;

  try {
    const base64 = payload
      .replace(/-/g, '+')
      .replace(/_/g, '/')
      .padEnd(Math.ceil(payload.length / 4) * 4, '=');

    const json = decodeURIComponent(
      atob(base64)
        .split('')
        .map((char) => '%' + char.charCodeAt(0).toString(16).padStart(2, '0'))
        .join(''),
    );

    return JSON.parse(json);
  } catch {
    return null;
  }
}
