<script setup>
import { computed } from 'vue';
import { VueDraggable } from 'vue-draggable-plus';

/**
 * EDashboardGrid — blocos de uma dashboard numa grade: cada um ocupa a linha inteira (`FULL`), metade (`HALF`) ou um
 * terço (`THIRD`); sem espaço (componente com menos de 640px) todos ocupam a linha. Com `draggable`, reordena
 * arrastando pela alça (um elemento com a classe `e-dashboard-grid__handle` dentro do bloco), com mouse ou toque.
 * Arrastar não tem teclado: quem ligar deve oferecer outra forma de mover (ex.: menu no bloco).
 *
 * @example
 * <EDashboardGrid :items="blocks" draggable @reorder="blocks = $event">
 *   <template #default="{ item }">
 *     <EIcon icon="drag_indicator" class="e-dashboard-grid__handle" aria-hidden="true" />
 *     {{ item.title }}
 *   </template>
 * </EDashboardGrid>
 */
const props = defineProps({
  /** Blocos, na ordem da tela: `{ key, width: 'FULL'|'HALF'|'THIRD' }` e o que o slot precisar. */
  items: {
    type: Array,
    default: () => [],
  },
  /** Propriedade que identifica o bloco (o estado dele é mantido quando muda de lugar). */
  itemKey: {
    type: String,
    default: 'key',
  },
  /** Permite reordenar arrastando pela alça. */
  draggable: {
    type: Boolean,
    default: false,
  },
});

/** `reorder(items)`: a lista na nova ordem, depois de um arraste. */
const emit = defineEmits(['reorder']);

const model = computed({
  get: () => [...props.items],
  set: (items) => emit('reorder', items),
});

// O SortableJS ignora `prefers-reduced-motion` sozinho.
const animation = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 0 : 150;
const WIDTHS = { FULL: 'full', HALF: 'half', THIRD: 'third' };
</script>

<template>
  <div class="e-dashboard-grid">
    <VueDraggable
      v-model="model"
      tag="ul"
      class="e-dashboard-grid__list"
      handle=".e-dashboard-grid__handle"
      :disabled="!draggable"
      :animation="animation"
      ghost-class="e-dashboard-grid__item--ghost"
    >
      <li
        v-for="(item, index) in items"
        :key="item[itemKey]"
        class="e-dashboard-grid__item"
        :class="`e-dashboard-grid__item--${WIDTHS[item.width] ?? 'full'}`"
      >
        <slot :item="item" :index="index" />
      </li>
    </VueDraggable>
  </div>
</template>

<style lang="scss" scoped>
.e-dashboard-grid {
  container-type: inline-size;
  min-width: 0;
}

.e-dashboard-grid__list {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: var(--e-space-4);
  margin: 0;
  padding: 0;
  list-style: none;
}

.e-dashboard-grid__item {
  grid-column: span 6;
  min-width: 0;

  &--ghost {
    opacity: 0.5;
  }

  // A alça é do bloco (slot): sem rolar a página ao arrastar por ela no toque.
  :deep(.e-dashboard-grid__handle) {
    flex-shrink: 0;
    color: var(--e-color-text-secondary);
    cursor: grab;
    touch-action: none;
  }
}

@container (min-width: 640px) {
  .e-dashboard-grid__item--half {
    grid-column: span 3;
  }

  .e-dashboard-grid__item--third {
    grid-column: span 2;
  }
}
</style>
