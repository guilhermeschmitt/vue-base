<script setup>
/**
 * EIcon — ícone Material Symbols (Google), auto-hospedado pelo pacote.
 *
 * Renderiza um glifo da fonte "Material Symbols Outlined" a partir do nome
 * do ícone, usando a mesma nomenclatura do catálogo oficial
 * (https://fonts.google.com/icons). Não define cor nem tamanho próprios —
 * herda `color` e `font-size` do elemento pai, então normalmente é
 * estilizado de fora (ex.: dentro do EButton).
 *
 * A app hospedeira precisa importar, além do `style.css` da lib, também o
 * `@guilherme/vue-base/icons.css` (contém o @font-face; é um arquivo
 * separado — ~3.9MB — para não inflar o style.css principal):
 *
 * ```js
 * import '@guilherme/vue-base/style.css';
 * import '@guilherme/vue-base/icons.css';
 * ```
 *
 * @example
 * <EIcon icon="search" />
 */
defineProps({
  /** Nome do ícone Material Symbols (ex.: "search", "close", "check_circle"). */
  icon: {
    type: String,
    required: true,
  },
});
</script>

<template>
  <span class="material-symbols-outlined" aria-hidden="true">{{ icon }}</span>
</template>
