import Core from "../Core";
import { usePermission } from "../composables/permission";

// `Core.auth.isAuthenticated` só reflete um access token vigente — um F5 com
// o access token vencido mas o refresh token ainda válido cairia em `false`
// mesmo com sessão recuperável (o interceptor de `HttpRequest.js` renovaria
// sozinho na próxima chamada de API). `mustRefreshToken()` cobre esse caso:
// `true` quando há refresh token pra tentar renovar. Uma sessão "existe" se
// qualquer um dos dois for verdadeiro.
function hasSession() {
  return !!(Core.auth?.isAuthenticated || Core.auth?.mustRefreshToken());
}

export function registerRouterGuards(router, options = {}) {
  router.beforeEach((to, from, next) => {
    // Só a rota catch-all (`notFoundRoute`, ver `src/router/notFoundRoute.js`)
    // é protegida por sessão aqui — checar "precisa estar logado" pra toda
    // rota autenticada fica pra quando o restante do enforcement também
    // existir; ver TODO em `ELayoutAuthenticated.vue`. Isso é suficiente pra
    // cobrir o caso de rota autenticada mas sem sessão (ver abaixo).
    if (to.name === "base.not-found" && !hasSession()) {
      next({ name: "base.login" });
      return;
    }

    // Rota com `meta.permission` (string ou array de strings, ver
    // `checkPermissions.js`) exige que a role do usuário logado bata —
    // `hasPermission` já cobre "não tem sessão" sozinho (role vem de
    // `appInfo.user?.role`, `undefined` sem sessão, nunca bate com nada
    // exceto uma checagem vazia), então não precisa de nenhuma checagem
    // extra de sessão aqui: quem não está logado e tenta uma rota
    // protegida cai no mesmo redirecionamento pra `base.not-found` que
    // quem está logado mas sem a permissão — e, por já não ter sessão, o
    // próximo `beforeEach` (o bloco acima, pra essa nova navegação) manda
    // direto pro login em vez de mostrar a 404. Não revela se a rota existe
    // nem se é só uma questão de permissão pra quem não está autenticado.
    if (to.meta?.permission && !usePermission().hasPermission(to.meta.permission)) {
      next({ name: "base.not-found" });
      return;
    }

    next();
  });
}
