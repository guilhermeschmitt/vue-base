import ELayoutAuthenticated from './ELayoutAuthenticated.vue';
import { useAppInfo } from '../../composables/appInfo';

/**
 * `ELayoutAuthenticated` não recebe menu/usuário/empresa por prop — vem de
 * `Core.init(app, router, { menu, user, company })`, via `ESidebarMenu`
 * internamente (ver JSDoc dele). Aqui a história popula o mesmo estado
 * direto via `useAppInfo().setAppInfo(...)`, só pra demonstração.
 *
 * @type { import('@storybook/vue3-vite').Meta<typeof ELayoutAuthenticated> }
 */
export default {
  title: 'Components/Layout/ELayoutAuthenticated',
  component: ELayoutAuthenticated,
  tags: ['autodocs'],
};

export const Playground = {
  render: () => ({
    components: { ELayoutAuthenticated },
    setup() {
      useAppInfo().setAppInfo({
        menu: [
          { label: 'Dashboard', icon: 'dashboard', to: 'home' },
          { label: 'Cadastros', icon: 'folder', children: [{ label: 'Usuários', icon: 'group', to: 'home' }] },
        ],
        user: { name: 'Fulano da Silva', role: 'Administrador' },
        company: { name: 'Shopping' },
      });
    },
    template: `
      <ELayoutAuthenticated>
        <h1 style="margin-top: 0;">Conteúdo da página</h1>
        <p>Isto é o que entraria no lugar do <code>&lt;RouterView /&gt;</code> — a área à direita do menu, com o padding sincronizado à largura do rail (tente recolher/expandir pelo botão no topo do menu).</p>
      </ELayoutAuthenticated>
    `,
  }),
};
