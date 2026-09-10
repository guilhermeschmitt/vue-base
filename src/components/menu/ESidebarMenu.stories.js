import ESidebarMenu from './ESidebarMenu.vue';
import { useAppInfo } from '../../composables/appInfo';

/**
 * ESidebarMenu não recebe menu/usuário/empresa por prop — normalmente isso
 * vem de `Core.init(app, router, { menu, user, company })`. Aqui, como não
 * há uma app hospedeira chamando `Core.init`, a história popula o mesmo
 * estado direto via `useAppInfo().setAppInfo(...)`.
 *
 * O router de preview do Storybook só tem uma rota nomeada ("home", ver
 * `.storybook/preview.js`) — por isso alguns itens abaixo apontam pra ela
 * (e aparecem "ativos"/com o grupo auto-expandido), enquanto "Cartórios" e
 * "Relatórios" apontam pra nomes de rota que não existem aqui, de propósito:
 * é assim que fica um item cuja rota ainda não foi registrada (visual igual,
 * só não navega) — ver a nota sobre isso no JSDoc do próprio componente.
 * @type { import('@storybook/vue3-vite').Meta<typeof ESidebarMenu> }
 */
export default {
  title: 'Components/Menu/ESidebarMenu',
  component: ESidebarMenu,
  tags: ['autodocs'],
};

export const Playground = {
  render: () => ({
    components: { ESidebarMenu },
    setup() {
      useAppInfo().setAppInfo({
        menu: [
          { label: 'Dashboard', icon: 'dashboard', to: 'home' },
          {
            label: 'Cadastros',
            icon: 'folder',
            children: [
              { label: 'Usuários', icon: 'group', to: 'home' },
              { label: 'Cartórios', icon: 'apartment', to: 'cartorios.cartorios.list' },
            ],
          },
          { label: 'Relatórios', icon: 'bar_chart', to: 'relatorios.relatorios.list' },
        ],
        user: { name: 'Fulano da Silva', role: 'Administrador' },
        company: { name: 'Shopping' },
      });
    },
    template: `
      <div style="min-height: 400px;">
        <ESidebarMenu />
      </div>
    `,
  }),
};
