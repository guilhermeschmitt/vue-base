import { useAppInfo } from './appInfo';
import checkPermissions from '../router/checkPermissions';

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
 *
 * A string pode ser um papel (`"CLIENT_ADMIN"`) ou uma permissão de tela
 * (`"USERS:VIEW"`, contra `appInfo.user.screens`, da claim `screens` do token).
 * O `CLIENT_ADMIN` não tem atalho: as telas dele também vêm no token.
 *
 * Também aceita uma função `(user) => boolean`, chamada com `appInfo.user`
 * na hora da checagem — pra regras que dependem de mais que a role (ex.
 * `isDepartmentManager`, gestor de algum departamento). `ADMIN` libera
 * sempre, como nas chaves.
 */
function hasPermission(permissionNeeded, ufNeeded) {
  if (typeof permissionNeeded === 'boolean') return permissionNeeded;

  const { appInfo } = useAppInfo();
  if (typeof permissionNeeded === 'function')
    return appInfo.user?.role === 'ADMIN' || !!permissionNeeded(appInfo.user ?? {});
  const { role, clientUf, screens } = appInfo.user ?? {};
  return checkPermissions(permissionNeeded, ufNeeded, role, clientUf, screens);
}

/** Role que gere todos os departamentos (mesmo `DepartmentScope.ALL_DEPARTMENTS_ROLE` da java-base). */
export const ALL_DEPARTMENTS_ROLE = 'CLIENT_ADMIN';

/**
 * Gestor de algum departamento: o `CLIENT_ADMIN` (gere todos) ou quem tem a
 * claim `managedDepartments` não vazia (ver `AuthService`). Serve direto
 * como permissão de rota/menu (`permissions: isDepartmentManager`). Os
 * backends checam de novo — aqui é só pra mostrar/esconder.
 */
export function isDepartmentManager(user) {
  return user?.role === ALL_DEPARTMENTS_ROLE || (user?.managedDepartments?.length ?? 0) > 0;
}

/** O produto (código, ex. `"FLW"`) está entre os do token (`appInfo.user.products`)? */
export function hasProduct(user, code) {
  return (user?.products ?? []).some((product) => product.code === code);
}

/**
 * Permissão de rota/menu que, além de `permission` (papéis ou telas), exige o produto contratado. Serve pro que
 * segue só o papel: as permissões de tela da claim `screens` já saem só dos produtos do plano. Como em toda
 * função de permissão, o `ADMIN` passa sempre (os back-ends também não cobram produto dele).
 */
export function withProduct(code, permission) {
  return (user) =>
    hasProduct(user, code) && checkPermissions(permission, undefined, user.role, undefined, user.screens);
}

export function usePermission() {
  return {
    hasPermission,
  };
}
