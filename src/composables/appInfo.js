import { reactive } from "vue";

// Estado compartilhado (singleton, mesmo padrão do useTheme/useModal/useToast)
// com o menu/usuário/empresa da aplicação hospedeira — preenchido uma única
// vez via `Core.init(app, router, { menu, user, company })` e consumido
// internamente pelo `ESidebarMenu`, sem precisar passar nada por prop.
const state = reactive({
  menu: [],
  user: null,
  company: null,
});

function setAppInfo({ menu, user, company } = {}) {
  if (menu) state.menu = menu;
  if (user) state.user = user;
  if (company) state.company = company;
}

export function useAppInfo() {
  return {
    appInfo: state,
    setAppInfo,
  };
}
