<script setup>
import { computed } from 'vue';

/**
 * ECol — item de grid dentro de um `ERow` (ver `ERow.vue`), especifica
 * quantas das 16 colunas ocupa.
 *
 * `cols` aceita um número (mesmo span em qualquer largura de tela) ou um
 * objeto com breakpoints — mobile-first, "cascata": um breakpoint sem valor
 * próprio herda o valor do breakpoint anterior (do mesmo jeito que o grid do
 * Bootstrap funciona). Breakpoints disponíveis (iguais ao Bootstrap 5):
 * `sm` (≥576px), `md` (≥768px), `lg` (≥992px), `xl` (≥1200px), `xxl` (≥1400px).
 *
 * @example
 * <ECol :cols="8">...</ECol>
 * <ECol :cols="{ base: 16, md: 8, lg: 4 }">...</ECol>
 */
const props = defineProps({
  /**
   * Quantas das 16 colunas do `ERow` esse item ocupa. Um número aplica em
   * qualquer largura; um objeto (`{ base, sm, md, lg, xl, xxl }`) varia por
   * breakpoint — `base` é o valor mobile-first (obrigatório nesse caso).
   */
  cols: {
    type: [Number, String, Object],
    default: 16,
  },
});

const BREAKPOINTS = ['base', 'sm', 'md', 'lg', 'xl', 'xxl'];

const resolvedSpans = computed(() => {
  const raw = typeof props.cols === 'object' && props.cols !== null ? props.cols : { base: props.cols };

  let current = 16;
  return BREAKPOINTS.reduce((spans, breakpoint) => {
    if (raw[breakpoint] != null) current = Number(raw[breakpoint]);
    spans[breakpoint] = current;
    return spans;
  }, {});
});

const colStyle = computed(() => ({
  '--e-col-span-base': resolvedSpans.value.base,
  '--e-col-span-sm': resolvedSpans.value.sm,
  '--e-col-span-md': resolvedSpans.value.md,
  '--e-col-span-lg': resolvedSpans.value.lg,
  '--e-col-span-xl': resolvedSpans.value.xl,
  '--e-col-span-xxl': resolvedSpans.value.xxl,
}));
</script>

<template>
  <div class="e-col" :style="colStyle">
    <slot />
  </div>
</template>

<style lang="scss" scoped>
@use '../../styles/breakpoints' as bp;

.e-col {
  grid-column: span var(--e-col-span-base) / span var(--e-col-span-base);
}

@include bp.e-breakpoint-up(sm) {
  .e-col {
    grid-column: span var(--e-col-span-sm) / span var(--e-col-span-sm);
  }
}

@include bp.e-breakpoint-up(md) {
  .e-col {
    grid-column: span var(--e-col-span-md) / span var(--e-col-span-md);
  }
}

@include bp.e-breakpoint-up(lg) {
  .e-col {
    grid-column: span var(--e-col-span-lg) / span var(--e-col-span-lg);
  }
}

@include bp.e-breakpoint-up(xl) {
  .e-col {
    grid-column: span var(--e-col-span-xl) / span var(--e-col-span-xl);
  }
}

@include bp.e-breakpoint-up(xxl) {
  .e-col {
    grid-column: span var(--e-col-span-xxl) / span var(--e-col-span-xxl);
  }
}
</style>
