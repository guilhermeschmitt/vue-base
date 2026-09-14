import NotFound from "../views/errors/NotFound.vue";

/**
 * notFoundRoute — rota "catch-all" (`/:pathMatch(.*)*`) para qualquer URL
 * sem rota correspondente. Sem `meta.public` (fica `false`/undefined, de
 * propósito) — então `ELayout` renderiza dentro do `ELayoutAuthenticated`
 * (com `ESidebarMenu`), não do `ELayoutPublic`. `registerRouterGuards`
 * (`src/router/guards.js`) intercepta a navegação pra esta rota antes dela
 * renderizar: sem uma sessão válida (`Core.auth`), redireciona pra
 * `base.login` em vez de mostrar a 404 — evita expor a estrutura/menu da
 * app pra quem ainda não entrou. Só quem já está autenticado vê a página
 * 404 de fato.
 *
 * Assim como `publicRoutes`, precisa ser espalhada no array de rotas da app
 * hospedeira (`routes: [...publicRoutes, ...outrasRotas, notFoundRoute]`) —
 * a posição não importa pro casamento em si (o vue-router já dá prioridade
 * mínima pra rotas catch-all automaticamente, não importa a ordem de
 * registro), mas convencionalmente fica por último.
 */
const notFoundRoute = {
  path: "/:pathMatch(.*)*",
  name: "base.not-found",
  component: NotFound,
};

export default notFoundRoute;
