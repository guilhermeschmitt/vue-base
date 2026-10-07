<script setup>
import { computed, ref, watch } from 'vue';

/**
 * EAvatar — foto de uma pessoa num círculo; sem foto (ou se ela não carregar), as iniciais do nome numa cor
 * estável por pessoa (o mesmo nome cai sempre na mesma cor, escolhida entre os tokens da lib, com o texto escurecido
 * pra manter o contraste nos dois temas).
 *
 * Decorativo por padrão (`aria-hidden`), porque quase sempre o nome está escrito ao lado; sozinho, passe `label`
 * pra ele virar uma imagem com nome acessível.
 *
 * @example
 * <EAvatar name="Bruna Rocha" />
 * <EAvatar name="Bruna Rocha" :src="user.photoUrl" size="large" label="Bruna Rocha" />
 */
const props = defineProps({
  /** Nome da pessoa: dá as iniciais e a cor. */
  name: {
    type: String,
    default: '',
  },

  /** URL da foto; sem ela (ou com erro ao carregar), as iniciais. */
  src: {
    type: String,
    default: null,
  },

  /** `small` (24px), `medium` (36px), `large` (48px) ou `xlarge` (72px, cabeçalho de card/perfil). */
  size: {
    type: String,
    default: 'medium',
    validator: (value) => ['small', 'medium', 'large', 'xlarge'].includes(value),
  },

  /** Nome acessível quando o avatar aparece sozinho (sem ele, é decorativo). */
  label: {
    type: String,
    default: '',
  },
});

const TONES = ['primary', 'secondary', 'success', 'info', 'warning', 'danger'];

const failed = ref(false);
watch(
  () => props.src,
  () => (failed.value = false),
);

const showImage = computed(() => !!props.src && !failed.value);

const initials = computed(() => {
  const words = props.name.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return '?';
  const first = words[0][0];
  const last = words.length > 1 ? words[words.length - 1][0] : '';
  return `${first}${last}`.toUpperCase();
});

// Hash simples do nome → um dos tons: a mesma pessoa sempre na mesma cor.
const tone = computed(() => {
  let hash = 0;
  for (const char of props.name) hash = (hash * 31 + char.codePointAt(0)) >>> 0;
  return TONES[hash % TONES.length];
});

const a11y = computed(() => (props.label ? { role: 'img', 'aria-label': props.label } : { 'aria-hidden': 'true' }));
</script>

<template>
  <span
    class="e-avatar"
    :class="[`e-avatar--${size}`, showImage ? 'e-avatar--image' : `e-avatar--${tone}`]"
    v-bind="a11y"
  >
    <img v-if="showImage" class="e-avatar__image" :src="src" alt="" @error="failed = true" />
    <template v-else>{{ initials }}</template>
  </span>
</template>

<style lang="scss" scoped>
.e-avatar {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  border-radius: var(--e-radius-full);
  font-weight: var(--e-font-weight-semibold);
  line-height: 1;
  user-select: none;

  &--small {
    width: 24px;
    height: 24px;
    font-size: 0.625rem;
  }

  &--medium {
    width: 36px;
    height: 36px;
    font-size: var(--e-font-size-sm);
  }

  &--large {
    width: 48px;
    height: 48px;
    font-size: var(--e-font-size-base, 1rem);
  }

  &--xlarge {
    width: 72px;
    height: 72px;
    font-size: var(--e-font-size-2xl, 1.5rem);
  }

  &--image {
    background: var(--e-color-surface-hover);
  }

  @each $tone in primary, secondary, success, info, warning, danger {
    &--#{$tone} {
      color: color-mix(in srgb, var(--e-color-#{$tone}) 60%, var(--e-color-text));
      background: var(--e-color-#{$tone}-subtle);
    }
  }
}

.e-avatar__image {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
</style>
