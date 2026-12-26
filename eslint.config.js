import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import prettier from 'eslint-config-prettier';
import vue from 'eslint-plugin-vue';
import globals from 'globals';

export default defineConfig([
  globalIgnores(['dist', 'storybook-static', '.agents', '.claude']),
  js.configs.recommended,
  vue.configs['flat/essential'],
  {
    languageOptions: {
      globals: globals.browser,
    },
    rules: {
      // Argumentos posicionais e o `error` do `catch` sem uso fazem parte do estilo do projeto.
      'no-unused-vars': ['error', { args: 'none', caughtErrors: 'none' }],
    },
  },
  {
    files: ['vite.config.js', 'tests/**/*.js'],
    languageOptions: {
      globals: globals.node,
    },
  },
  // Sempre por último: desliga as regras de formatação, que são do Prettier.
  prettier,
]);
