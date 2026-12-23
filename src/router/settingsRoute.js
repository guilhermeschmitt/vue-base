import SettingsForm from '../views/settings/SettingsForm.vue';

/**
 * settingsRoute — rota das configurações do usuário logado (`base.settings`,
 * `src/views/settings/SettingsForm.vue`), exportada por `src/index.js` —
 * assim como `notFoundRoute`, a app hospedeira precisa espalhá-la no
 * próprio array de rotas (`routes: [...publicRoutes, ...outrasRotas,
 * settingsRoute]`). Sem `meta.public` (renderiza dentro do
 * `ELayoutAuthenticated`, com `ESidebarMenu`) e sem `meta.permission` — é
 * uma tela pessoal, qualquer usuário autenticado pode acessar a própria
 * conta, não tem sentido restringir por role.
 *
 * `ESidebarMenu` já tem um item estrutural "Settings" (ícone `settings`,
 * fixo no rodapé do rail, logo acima do toggle de tema — não é um item do
 * array `menu` de `Core.init`, igual `Logout`) apontando pro nome desta
 * rota; se a app hospedeira não espalhar `settingsRoute`, esse item vira um
 * elemento inerte (mesmo tratamento de qualquer link do menu pra uma rota
 * não registrada, ver `ESidebarMenu.vue`).
 */
const settingsRoute = {
  path: '/configuracoes',
  name: 'base.settings',
  component: SettingsForm,
};

export default settingsRoute;
