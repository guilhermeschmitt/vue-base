import { isArray } from 'lodash';

/**
 * `checkPermissions(permissionNeeded, ufNeeded, role, clientUf, screens)` — checa se
 * o usuário logado atende `permissionNeeded` (string ou array de strings; `null`/
 * `undefined`/array vazio significa "sem restrição", sempre libera). Cada string é
 * um papel (comparado com `role`, string única — ver
 * `AuthService._syncRoleFromAccessToken`) ou uma permissão de tela `TELA:AÇÃO`
 * (procurada em `screens`); numa lista, basta uma bater. `role === "ADMIN"`
 * sempre libera, mesmo que `"ADMIN"` não esteja em `permissionNeeded` —
 * bypass deliberado pro super-usuário.
 *
 * `ufNeeded`/`clientUf` continuam aceitos (checagem adicional de UF, `!==`
 * quando `ufNeeded` é passado) mas nenhum chamador da lib usa isso ainda —
 * fica pronto pra quando precisar, sem afetar quem só passa permissão.
 */
export default function checkPermissions(permissionNeeded, ufNeeded, role, clientUf, screens = []) {
  const isValidUf = () => !ufNeeded || ufNeeded === clientUf;

  if (!isValidUf()) return false;
  if (role === 'ADMIN') return true;

  const needed = isArray(permissionNeeded) ? permissionNeeded : [permissionNeeded].filter(Boolean);
  if (needed.length === 0) return true;

  return needed.some((permission) => permission === role || screens.includes(permission));
}
