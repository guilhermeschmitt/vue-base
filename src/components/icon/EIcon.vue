<script setup>
import { computed } from 'vue';

/**
 * EIcon — ícone Material Symbols (Google), auto-hospedado pelo pacote.
 *
 * Renderiza um glifo da fonte "Material Symbols Outlined" a partir do nome
 * do ícone, usando a mesma nomenclatura do catálogo oficial
 * (https://fonts.google.com/icons).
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
 *
 * @example Tamanho e cor customizados
 * <EIcon icon="favorite" size="large" color="var(--e-color-danger)" />
 */
const props = defineProps({
  /** Nome do ícone Material Symbols (ex.: "search", "close", "check_circle"). */
  icon: {
    type: String,
    required: true,
  },

  /**
   * Tamanho do ícone.
   * @values 'small' | 'medium' | 'large'
   */
  size: {
    type: String,
    default: 'medium',
    validator: (value) => ['small', 'medium', 'large'].includes(value),
  },

  /**
   * Cor do ícone — aceita qualquer valor CSS válido (ex.: "#ff5a1f",
   * "var(--e-color-danger)"). Se não for passada, o ícone herda a cor do
   * elemento pai (`currentColor`), que segue sendo o comportamento padrão.
   */
  color: {
    type: String,
    default: '',
  },
});

const style = computed(() => (props.color ? { color: props.color } : undefined));
</script>

<template>
  <span
    class="material-symbols-outlined"
    :class="`e-icon--size-${size}`"
    :style="style"
    aria-hidden="true"
  >{{ icon }}</span>
</template>

<style lang="scss" scoped>
.e-icon--size-small {
  font-size: 18px;
}

.e-icon--size-medium {
  font-size: 20px;
}

.e-icon--size-large {
  font-size: 24px;
}
</style>
