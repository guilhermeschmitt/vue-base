import { isArray } from "lodash";

/**
 * `checkPermissions(permissionNeeded, ufNeeded, role, clientUf)` — checa se
 * a `role` do usuário logado (string única — ver `AuthService._syncRoleFromAccessToken`)
 * atende `permissionNeeded` (string ou array de strings; `null`/`undefined`/
 * array vazio significa "sem restrição", sempre libera). `role === "ADMIN"`
 * sempre libera, mesmo que `"ADMIN"` não esteja em `permissionNeeded` —
 * bypass deliberado pro super-usuário.
 *
 * `ufNeeded`/`clientUf` continuam aceitos (checagem adicional de UF, `!==`
 * quando `ufNeeded` é passado) mas nenhum chamador da lib usa isso ainda —
 * fica pronto pra quando precisar, sem afetar quem só passa permissão.
 */
export default function checkPermissions(permissionNeeded, ufNeeded, role, clientUf) {
  const isValidUf = () => !ufNeeded || ufNeeded === clientUf;

  if (!isValidUf()) return false;
  if (role === "ADMIN") return true;

  const needed = isArray(permissionNeeded) ? permissionNeeded : [permissionNeeded].filter(Boolean);
  if (needed.length === 0) return true;

  return needed.includes(role);
}
