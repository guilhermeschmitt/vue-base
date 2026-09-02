import 'material-symbols/outlined.css';
import '../src/styles/tokens.scss';
import { useTheme } from '../src/composables/theme';

const { setTheme } = useTheme();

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
        template: '<div style="background: var(--e-color-bg); color: var(--e-color-text); min-height: 100vh; padding: var(--e-space-6); box-sizing: border-box;"><story /></div>',
      };
    },
  ],
};

export default preview;
