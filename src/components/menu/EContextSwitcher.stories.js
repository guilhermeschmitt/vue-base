import EContextSwitcher from './EContextSwitcher.vue';
import { useAppInfo } from '../../composables/appInfo';

/**
 * Os contextos vêm de `appInfo.user.contexts` (o `AuthService` preenche); aqui a história popula o estado direto.
 * Escolher um item falha com um toast, porque não há `Core.auth` no Storybook.
 * @type { import('@storybook/vue3-vite').Meta<typeof EContextSwitcher> }
 */
export default {
  title: 'Components/Menu/EContextSwitcher',
  component: EContextSwitcher,
  tags: ['autodocs'],
};

export const Playground = {
  args: { compact: false },
  render: (args) => ({
    components: { EContextSwitcher },
    setup() {
      useAppInfo().setAppInfo({
        user: {
          contexts: [
            { kind: 'WORK', clientId: 1, clientName: 'Acme', current: true },
            { kind: 'MEMBER', clientId: 2, clientName: 'Bem Estar Academia', current: false },
          ],
        },
      });
      return { args };
    },
    template: '<div style="width: 240px; min-height: 200px;"><EContextSwitcher v-bind="args" /></div>',
  }),
};
