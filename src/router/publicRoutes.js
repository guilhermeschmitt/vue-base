import LoginForm from "../views/auth/LoginForm.vue";
import EsqueciSenhaForm from "../views/auth/EsqueciSenhaForm.vue";
import RecuperarSenhaForm from "../views/auth/RecuperarSenhaForm.vue";
import RenovarSenhaForm from "../views/auth/RenovarSenhaForm.vue";
import Core from "../Core";

const publicRoutes = [
  {
    path: "/login",
    name: "base.login",
    component: LoginForm,
    meta: {
      public: true,
    },
  },
  {
    path: "/logout",
    name: "base.logout",
    meta: {
      public: true,
    },
    beforeEnter: async (to, from, next) => {
      // `AuthService.logout()` já limpa a sessão local e redireciona pro
      // login sozinha via `window.location.href` (best-effort mesmo se a
      // chamada ao backend falhar) — ver `AuthService._forceLogout`.
      // `next(false)` só evita o Vue Router tentar renderizar esta rota
      // (sem `component`) no instante entre o `await` e o navegador
      // efetivamente trocar de página.
      await Core.auth?.logout();
      next(false);
    },
  },
  {
    path: "/esqueci-senha",
    name: "base.esqueci-senha",
    component: EsqueciSenhaForm,
    meta: {
      public: true,
    },
  },
  {
    path: "/recuperar-senha",
    name: "base.recuperar-senha",
    component: RecuperarSenhaForm,
    props: (route) => ({ token: route.query.token }),
    meta: {
      public: true,
    },
  },
  {
    path: "/renovar-senha",
    name: "base.renovar-senha",
    component: RenovarSenhaForm,
    meta: {
      public: true,
    },
  },
];

// Variante de publicRoutes para uso fora do contexto SPA: para toda rota pública
// que não tem seu próprio `beforeEnter`, força um reload completo do navegador de
// volta para a raiz do app (preservando o hash atual) em vez de uma navegação
// interna do vue-router.
const publicRoutesRedirected = publicRoutes.map((el) => {
  return {
    ...el,
    ...(!el.beforeEnter && {
      redirect: () => {
        window.location.href = `${window.location.origin}/${window.location.hash}`;
      },
    }),
  };
});

export { publicRoutes, publicRoutesRedirected };
