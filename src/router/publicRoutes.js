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
    path: "logout",
    name: "base.logout",
    meta: {
      public: true,
    },
    beforeEnter: async (to, from, next) => {
      //logout
      window.location.href = window.location.origin;
      next();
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
    props: (route) => ({ query: route.query.token }),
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

//O QUE ISSO AQUI FAZ?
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
