import Core from "../Core";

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
    // é protegida aqui — checar sessão pra toda rota autenticada fica pra
    // quando o restante do enforcement (permissões por rota, etc.) também
    // existir; ver TODO em `ELayoutAuthenticated.vue`.
    if (to.name === "base.not-found" && !hasSession()) {
      next({ name: "base.login" });
      return;
    }

    next();
  });
}
