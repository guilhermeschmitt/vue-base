export function registerRouterGuards(router, options = {}) {
  router.beforeEach((to, from, next) => {
    // autenticação
    // permissões
    // etc.

    next();
  });
}
