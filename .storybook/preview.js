import 'material-symbols/outlined.css';
import '../src/styles/tokens.scss';
import '../src/styles/rowActions.scss';
import { setup } from '@storybook/vue3-vite';
import { createMemoryHistory, createRouter } from 'vue-router';
import { useTheme } from '../src/composables/theme';

const { setTheme } = useTheme();

// Router mínimo só pra `useRouter()`/`useRoute()` não quebrarem em
// componentes que dependem deles (EForm, EHeader, EInputDate, ESelect, ...).
// Sem rotas reais registradas — o suficiente pra montar os componentes;
// navegação de verdade (router.push pra uma rota nomeada) não é o foco aqui.
const router = createRouter({
  history: createMemoryHistory(),
  routes: [{ path: '/', name: 'home', component: { template: '<div />' } }],
});

setup((app) => {
  app.use(router);
});

/** @type { import('@storybook/vue3-vite').Preview } */
const preview = {
  parameters: {
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },

    a11y: {
      test: 'todo',
    },
  },

  globalTypes: {
    theme: {
      description: 'Tema claro/escuro da biblioteca (useTheme)',
      toolbar: {
        title: 'Tema',
        icon: 'circlehollow',
        items: [
          { value: 'light', icon: 'sun', title: 'Claro' },
          { value: 'dark', icon: 'moon', title: 'Escuro' },
          { value: 'system', icon: 'browser', title: 'Sistema' },
        ],
        dynamicTitle: true,
      },
    },
  },

  initialGlobals: {
    theme: 'light',
  },

  decorators: [
    (story, context) => {
      setTheme(context.globals.theme || 'light');

      return {
        components: { story },
        template:
          '<div style="background: var(--e-color-bg); color: var(--e-color-text); min-height: 100vh; padding: var(--e-space-6); box-sizing: border-box;"><story /></div>',
      };
    },
  ],
};

export default preview;
