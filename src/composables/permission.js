import { reactive } from "vue";
import checkPermissions from "../router/checkPermissions";

// Estado compartilhado (singleton, mesmo padrão do useTheme/useAppInfo) com
// as permissões e a UF do usuário logado na app hospedeira — preenchido uma
// única vez via `Core.init(app, router, { permissions, clientUf })`.
const state = reactive({
  permissions: [],
  clientUf: null,
});

function setPermissions({ permissions, clientUf } = {}) {
  if (permissions) state.permissions = permissions;
  if (clientUf !== undefined) state.clientUf = clientUf;
}

// Aceita tanto uma permissão já resolvida (booleano — passa direto, sem
// checar nada) quanto uma permissão por chave (string ou array de strings,
// checada contra o estado atual via checkPermissions.js) — assim qualquer
// componente que recebe uma prop de permissão (EHeader, EViewButton,
// EEditButton, EDeleteButton, ETable) aceita os dois formatos com uma única
// chamada, sem duplicar essa checagem em cada um.
function hasPermission(permissionNeeded, ufNeeded) {
  if (typeof permissionNeeded === "boolean") return permissionNeeded;

  return checkPermissions(permissionNeeded, ufNeeded, state.permissions, state.clientUf);
}

export function usePermission() {
  return {
    permissionState: state,
    setPermissions,
    hasPermission,
  };
}
