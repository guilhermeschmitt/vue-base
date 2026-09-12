<script setup>
import { computed } from 'vue';

/**
 * ESkeleton — retângulo (ou círculo) placeholder com efeito de brilho
 * varrendo da esquerda pra direita, pro estado de carregamento de qualquer
 * componente parecer "conteúdo prestes a aparecer" em vez de uma tela em
 * branco com spinner. É a peça crua — empilhe vários pra montar a forma do
 * conteúdo real (ex.: uma linha larga pro título + linhas menores pro
 * texto). `ECard`/`ETable` já usam isso internamente nos próprios estados
 * de `loading`; use direto também em qualquer lugar que precise do mesmo
 * efeito (ex.: um card de dashboard customizado).
 *
 * @example
 * <ESkeleton height="1.5rem" width="40%" />
 * <ESkeleton circle width="40px" height="40px" />
 */
const props = defineProps({
  /** Largura — número (`vira px`) ou qualquer valor CSS (`"40%"`, `"12rem"`). */
  width: {
    type: [String, Number],
    default: '100%',
  },

  /** Altura — número (vira `px`) ou qualquer valor CSS. */
  height: {
    type: [String, Number],
    default: '1rem',
  },

  /** Renderiza um círculo (avatar/ícone) em vez de um retângulo arredondado. */
  circle: {
    type: Boolean,
    default: false,
  },

  /** Raio de borda do retângulo — usa `--e-radius-sm` por padrão; ignorado se `circle`. */
  radius: {
    type: String,
    default: '',
  },
});

function toCssSize(value) {
  return typeof value === 'number' ? `${value}px` : value;
}

const style = computed(() => ({
  width: toCssSize(props.width),
  height: toCssSize(props.height),
  borderRadius: props.circle ? '50%' : props.radius || 'var(--e-radius-sm)',
}));
</script>

<template>
  <span class="e-skeleton" :style="style" aria-hidden="true" />
</template>

<style lang="scss" scoped>
.e-skeleton {
  display: inline-block;
  flex-shrink: 0;
  background-image: linear-gradient(
    90deg,
    var(--e-color-skeleton) 25%,
    var(--e-color-skeleton-shine) 50%,
    var(--e-color-skeleton) 75%
  );
  background-size: 200% 100%;
  animation: e-skeleton-shine 1.6s ease-in-out infinite;
}

@media (prefers-reduced-motion: reduce) {
  .e-skeleton {
    animation: none;
    background-image: none;
    background-color: var(--e-color-skeleton);
  }
}

@keyframes e-skeleton-shine {
  from {
    background-position: 150% 0;
  }
  to {
    background-position: -50% 0;
  }
}
</style>
