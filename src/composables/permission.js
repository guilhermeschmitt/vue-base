import { useAppInfo } from "./appInfo";
import checkPermissions from "../router/checkPermissions";

/**
 * `usePermission()` — não é mais um estado "singleton imperativo" próprio
 * (como já foi, com `permissions`/`clientUf` preenchidos via
 * `Core.init(..., { permissions, clientUf })`): a role do usuário logado
 * agora vem de `appInfo.user.role` (`useAppInfo()`), sincronizada
 * automaticamente pelo `AuthService` a partir da claim `role` do JWT (ver
 * `AuthService._syncRoleFromAccessToken`) — uma única fonte pra role,
 * usada tanto pelo perfil no `ESidebarMenu` quanto por aqui. Não há mais
 * nada pra configurar em `Core.init` pra permissão funcionar.
 *
 * `hasPermission(permissionNeeded, ufNeeded)` aceita tanto uma permissão já
 * resolvida (booleano — passa direto, sem checar nada) quanto uma permissão
 * por chave (string ou array de strings, checada contra a role atual via
 * `checkPermissions.js`) — assim qualquer prop de permissão da lib
 * (`createPermission` do `EHeader`; `permission` do `EViewButton`/
 * `EEditButton`/`EDeleteButton`; `meta.permission` de rota; `permissions`
 * de item de menu) aceita os dois formatos com uma única chamada.
 */
function hasPermission(permissionNeeded, ufNeeded) {
  if (typeof permissionNeeded === "boolean") return permissionNeeded;

  const { appInfo } = useAppInfo();
  return checkPermissions(permissionNeeded, ufNeeded, appInfo.user?.role, appInfo.user?.clientUf);
}

export function usePermission() {
  return {
    hasPermission,
  };
}
