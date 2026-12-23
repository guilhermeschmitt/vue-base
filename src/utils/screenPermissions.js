// Letras das ações padrão na claim `screens` (o java-test monta, ver `AccessClaimService`).
const STANDARD_ACTIONS = { V: 'VIEW', A: 'ADD', E: 'EDIT', D: 'DELETE' };

/**
 * `expandScreenPermissions(claim)` — transforma a claim `screens` do access token (curta:
 * `{ "USERS": "VAED", "APPROVALS": "V,APPROVE" }`, letras das ações padrão e, depois de vírgula, as outras pelo nome)
 * na lista de permissões de tela que o `hasPermission` entende: `["USERS:VIEW", "USERS:ADD", ...]`. Sem claim ou em
 * formato inesperado, `[]`.
 */
export function expandScreenPermissions(claim) {
  if (!claim || typeof claim !== 'object') return [];

  return Object.entries(claim).flatMap(([screen, value]) => {
    if (typeof value !== 'string') return [];
    const [letters, ...others] = value.split(',');
    const standard = [...letters].map((letter) => STANDARD_ACTIONS[letter]).filter(Boolean);
    return [...standard, ...others.filter(Boolean)].map((action) => `${screen}:${action}`);
  });
}
