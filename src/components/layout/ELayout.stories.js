import ELayout from './ELayout.vue';
import EButton from '../button/EButton.vue';
import { useModal } from '../../composables/modal';
import { useToast } from '../../composables/toast';

/**
 * `ELayout` não tem props — só monta o conteúdo do slot junto com
 * `EModalContainer`/`EToast`. Os botões abaixo demonstram que `useModal`/
 * `useToast` já funcionam em qualquer lugar dentro dele, sem precisar
 * declarar os containers manualmente.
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
      const { onConfirm } = useModal();
      const toast = useToast();

      return {
        openModal: () => onConfirm({ title: 'Funciona!', message: 'Esse modal veio do EModalContainer dentro do ELayout.' }),
        showToast: () => toast.success('Esse toast veio do EToast dentro do ELayout.'),
      };
    },
    template: `
      <ELayout>
        <div style="display: flex; gap: 8px;">
          <EButton label="Abrir modal" @click="openModal" />
          <EButton type="secondary" label="Mostrar toast" @click="showToast" />
        </div>
      </ELayout>
    `,
  }),
};

export const Playground = {};
