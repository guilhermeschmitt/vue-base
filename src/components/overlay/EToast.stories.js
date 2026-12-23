import EToast from './EToast.vue';
import EButton from '../button/EButton.vue';
import { useToast } from '../../composables/toast';

/**
 * `EToast` não recebe props — renderiza a fila do `useToast()`. Clique nos
 * botões abaixo pra disparar toasts de verdade.
 *
 * @type { import('@storybook/vue3-vite').Meta<typeof EToast> }
 */
export default {
  title: 'Components/Overlay/EToast',
  component: EToast,
  tags: ['autodocs'],
  render: () => ({
    components: { EToast, EButton },
    setup() {
      const toast = useToast();

      return {
        success: () => toast.success('Registro incluído com sucesso.'),
        error: () => toast.error('Não foi possível salvar o registro.'),
        info: () => toast.info('Você tem 3 notificações novas.'),
        warn: () => toast.warn('Alguns campos ainda não foram preenchidos.'),
        sticky: () =>
          toast.add({
            severity: 'info',
            summary: 'Fixo',
            detail: 'Esse toast não some sozinho — feche pelo "×".',
            sticky: true,
          }),
      };
    },
    template: `
      <div style="display: flex; gap: 8px; flex-wrap: wrap;">
        <EButton type="primary" label="success" @click="success" />
        <EButton type="danger" label="error" @click="error" />
        <EButton type="secondary" label="info" @click="info" />
        <EButton type="secondary" outlined label="warn" @click="warn" />
        <EButton type="secondary" outlined label="sticky" @click="sticky" />
        <EToast />
      </div>
    `,
  }),
};

export const Playground = {};
