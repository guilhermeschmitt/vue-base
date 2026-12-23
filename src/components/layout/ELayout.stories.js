import ELayout from './ELayout.vue';
import EButton from '../button/EButton.vue';
import { useModal } from '../../composables/modal';
import { useToast } from '../../composables/toast';
import { useRouter } from 'vue-router';

/**
 * `ELayout` não recebe mais conteúdo via slot (era `<ELayout><RouterView />
 * </ELayout>`, agora é só `<ELayout />`) — ele renderiza o `<RouterView />`
 * por dentro e decide sozinho, por `route.meta.public`, se entra dentro do
 * `ELayoutAuthenticated` ou do `ELayoutPublic`. Os botões abaixo navegam
 * entre uma rota registrada só pra esta história com `meta.public: true` e a
 * rota "home" do router de preview (sem `meta.public`), pra demonstrar a
 * troca de layout de verdade — e também que `EModalContainer`/`EToast`
 * continuam funcionando em qualquer lugar da árvore, mesmo com o gatilho
 * fora do `ELayout`.
 *
 * @type { import('@storybook/vue3-vite').Meta<typeof ELayout> }
 */
export default {
  title: 'Components/Layout/ELayout',
  component: ELayout,
  tags: ['autodocs'],
  render: () => ({
    components: { ELayout, EButton },
    setup() {
      const router = useRouter();
      if (!router.hasRoute('storybook.e-layout.public-demo')) {
        router.addRoute({
          name: 'storybook.e-layout.public-demo',
          path: '/e-layout-public-demo',
          meta: { public: true },
          component: { template: '<p>Conteúdo de uma rota pública (ex.: tela de login).</p>' },
        });
      }

      const { onConfirm } = useModal();
      const toast = useToast();

      return {
        goAuthenticated: () => router.push({ name: 'home' }),
        goPublic: () => router.push({ name: 'storybook.e-layout.public-demo' }),
        openModal: () =>
          onConfirm({
            title: 'Funciona!',
            message: 'Esse modal veio do EModalContainer dentro do ELayout, mesmo o gatilho estando fora dele.',
          }),
        showToast: () => toast.success('Esse toast veio do EToast dentro do ELayout.'),
      };
    },
    template: `
      <div style="display: flex; gap: 8px; margin-bottom: 16px;">
        <EButton label="Ir pra rota autenticada" @click="goAuthenticated" />
        <EButton label="Ir pra rota pública" @click="goPublic" />
        <EButton type="secondary" label="Abrir modal" @click="openModal" />
        <EButton type="secondary" label="Mostrar toast" @click="showToast" />
      </div>
      <ELayout />
    `,
  }),
};

export const Playground = {};
