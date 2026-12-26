import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { resolve } from 'path';
import { copyFileSync, mkdirSync, writeFileSync } from 'fs';

// Copia a fonte Material Symbols (usada pelo EIcon) para dist/icons/ como
// arquivo estático, fora do pipeline de assets do Vite. Em build de
// biblioteca, qualquer url() referenciado a partir do CSS compilado é
// embutido como base64 (Vite não sabe o path público final da app
// hospedeira), o que infla o style.css principal em ~5MB por causa da fonte.
// Ver src/styles/icons.scss para mais contexto.
function copyIconFont() {
  return {
    name: 'copy-icon-font',
    generateBundle() {
      const outDir = resolve(__dirname, 'dist/icons');
      mkdirSync(outDir, { recursive: true });

      copyFileSync(
        resolve(__dirname, 'node_modules/material-symbols/material-symbols-outlined.woff2'),
        resolve(outDir, 'material-symbols-outlined.woff2'),
      );

      writeFileSync(
        resolve(outDir, 'material-symbols-outlined.css'),
        `@font-face {
  font-family: "Material Symbols Outlined";
  font-style: normal;
  font-weight: 100 700;
  font-display: block;
  src: url("./material-symbols-outlined.woff2") format("woff2");
}
`,
      );
    },
  };
}

export default defineConfig({
  plugins: [vue(), copyIconFont()],

  // Vitest (`npm test`): os testes ficam em `tests/`, fora do que é publicado.
  test: {
    environment: 'jsdom',
    include: ['tests/**/*.test.js'],
    restoreMocks: true,
    unstubGlobals: true,
  },

  build: {
    assetsInlineLimit: 0,

    lib: {
      entry: resolve(__dirname, 'src/index.js'),
      name: 'MyVueCore',
      fileName: 'my-vue-core',
    },

    rollupOptions: {
      external: ['vue', 'vue-router'],

      output: {
        globals: {
          vue: 'Vue',
          'vue-router': 'VueRouter',
        },
      },
    },
  },
});
