<script setup>
import { computed, ref, useId } from 'vue';
import { VueDraggable } from 'vue-draggable-plus';
import EButton from '../button/EButton.vue';
import EIcon from '../icon/EIcon.vue';
import ESkeleton from '../panel/ESkeleton.vue';

/**
 * EKanban — quadro de colunas com cards (kanban). Cada coluna é independente:
 * traz os próprios itens, o total (contador do cabeçalho) e, quando há mais
 * itens do que os carregados, um botão "Load more" que emite `load-more` com
 * a chave da coluna — quem usa busca a próxima página e acrescenta em
 * `items`. O card é todo de quem usa (slot `card`); o quadro só cuida de
 * colunas, contagem, carregamento, vazio e arrastar.
 *
 * Arrastar (SortableJS via `vue-draggable-plus`) é opcional (`draggable`):
 * o card vai direto pro array `items` da coluna de destino — o mesmo array
 * reativo que veio na prop, então o pai vê a mudança — e `move` é emitido
 * depois. `can-move(item, from, to)` bloqueia destinos não permitidos
 * enquanto o card ainda está sendo arrastado — durante o arrasto, as colunas que não
 * aceitam o card ficam apagadas e as que aceitam ganham contorno. `can-drag(item, key)`
 * trava cards que não vão pra lugar nenhum; `sortable: false` desliga reordenar dentro
 * da coluna (quando a ordem vem de uma ordenação, não da posição). Arrastar não tem
 * alternativa de teclado: ofereça outra forma de mover (ex.: um menu no card).
 *
 * Em telas estreitas as colunas rolam na horizontal, uma por vez (scroll snap).
 * Com `height`, o quadro ocupa essa altura e cada coluna rola sozinha.
 *
 * `columns`: `{ key, title, items, total?, icon?, loading?, hasMore? }[]` —
 * `loading` sem itens mostra skeletons; com itens, deixa o "Load more" carregando.
 *
 * @example
 * <EKanban :columns="columns" height="calc(100dvh - 200px)" @load-more="loadMore">
 *   <template #card="{ item }">
 *     <MyCard :task="item" />
 *   </template>
 * </EKanban>
 */
const props = defineProps({
  /** Colunas do quadro — ver formato no topo. */
  columns: {
    type: Array,
    required: true,
  },

  /** Campo de cada item usado como chave única (no `v-for` e no arrastar). */
  itemKey: {
    type: String,
    default: 'id',
  },

  /** Altura do quadro (qualquer valor CSS). Com ela, cada coluna rola sozinha; sem ela, as colunas crescem. */
  height: {
    type: String,
    default: '',
  },

  /** Largura mínima de cada coluna (qualquer valor CSS). Colunas dividem o espaço que sobrar. */
  columnMinWidth: {
    type: String,
    default: '272px',
  },

  /** Permite arrastar cards entre colunas (e dentro da mesma, se `sortable`). */
  draggable: {
    type: Boolean,
    default: false,
  },

  /** Com `draggable`: permite reordenar dentro da mesma coluna. Desligue quando a ordem vem de uma ordenação. */
  sortable: {
    type: Boolean,
    default: true,
  },

  /** Com `draggable`: `(item, columnKey) => boolean` — `false` trava o card (não dá pra pegar). */
  canDrag: {
    type: Function,
    default: null,
  },

  /**
   * Com `draggable`: `(item, fromKey, toKey) => boolean` — `false` impede soltar o card nessa coluna.
   * Sem ela, qualquer destino é permitido.
   */
  canMove: {
    type: Function,
    default: null,
  },

  /** Texto do botão que carrega mais itens de uma coluna. */
  loadMoreLabel: {
    type: String,
    default: 'Load more',
  },

  /** Texto de uma coluna sem itens. */
  emptyText: {
    type: String,
    default: 'Nothing here',
  },

  /** Quantos skeletons mostrar numa coluna carregando sem itens. */
  skeletonCount: {
    type: Number,
    default: 3,
  },
});

const emit = defineEmits({
  /** Pediu mais itens da coluna `key`. */
  'load-more': (key) => key !== undefined,
  /** Um card foi solto em outra posição: `{ item, from, to, oldIndex, newIndex }` (`from`/`to` = chaves das colunas). */
  move: (payload) => !!payload,
});

const boardId = useId();

// Sem animação de reordenar pra quem pediu menos movimento no sistema.
const animation = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 0 : 150;

const boardStyle = computed(() => ({
  '--e-kanban-height': props.height || 'auto',
  '--e-kanban-column-min-width': props.columnMinWidth,
}));

function columnOf(key) {
  return props.columns.find((column) => String(column.key) === String(key));
}

function itemOf(column, key) {
  return column?.items.find((item) => String(item[props.itemKey]) === String(key));
}

// Card sendo arrastado agora: `{ item, from }` — usado pra marcar as colunas que aceitam ou não.
const dragging = ref(null);

function isLocked(item, column) {
  return !props.draggable || (!!props.canDrag && props.canDrag(item, column.key) === false);
}

function dropState(column) {
  if (!dragging.value || String(column.key) === String(dragging.value.from)) return '';
  const allowed = !props.canMove || props.canMove(dragging.value.item, dragging.value.from, column.key) !== false;
  return allowed ? 'e-kanban__column--drop-allowed' : 'e-kanban__column--drop-blocked';
}

// Última posição do ponteiro durante o arrasto (arrastar nativo = dragover; toque/fallback = pointer/touch).
let pointer = null;

function trackPointer(event) {
  const point = event.touches?.[0] || event;
  if (point.clientX || point.clientY) pointer = { x: point.clientX, y: point.clientY };
}

const POINTER_EVENTS = ['dragover', 'pointermove', 'touchmove'];

function onStart(event) {
  const from = columnOf(event.from.dataset.column);
  dragging.value = { item: itemOf(from, event.item.dataset.key), from: from?.key };
  pointer = null;
  POINTER_EVENTS.forEach((name) => document.addEventListener(name, trackPointer, { passive: true, capture: true }));
}

// Coluna embaixo do ponto em que o card foi solto: null = fora de qualquer coluna; undefined = ponto
// desconhecido (nenhum evento de ponteiro chegou) — aí vale o destino do próprio Sortable.
function releasedOver() {
  if (!pointer) return undefined;
  return document.elementFromPoint(pointer.x, pointer.y)?.closest('[data-column-key]')?.dataset.columnKey ?? null;
}

// Devolve o card pra coluna de origem, na posição de antes.
function putBack(from, to, key, oldIndex) {
  const item = itemOf(to, key);
  if (!item || !from) return;
  to.items = to.items.filter((current) => current !== item);
  const items = [...from.items];
  items.splice(Math.min(oldIndex, items.length), 0, item);
  from.items = items;
}

function onMove(event) {
  if (!props.canMove) return true;
  const from = columnOf(event.from.dataset.column);
  const to = columnOf(event.to.dataset.column);
  return props.canMove(itemOf(from, event.dragged.dataset.key), from?.key, to?.key) !== false;
}

function onEnd(event) {
  dragging.value = null;
  POINTER_EVENTS.forEach((name) => document.removeEventListener(name, trackPointer, { capture: true }));
  if (event.from === event.to && event.oldIndex === event.newIndex) return;
  const from = columnOf(event.from.dataset.column);
  const to = columnOf(event.to.dataset.column);
  // Destino recusado no fim do caminho: o Sortable deixa o card na última coluna permitida por onde ele
  // passou (ex.: arrastando por cima de uma coluna do meio). Só vale se foi solto em cima da própria coluna.
  const over = releasedOver();
  if (from !== to && over !== undefined && String(over) !== String(to?.key)) {
    putBack(from, to, event.item.dataset.key, event.oldIndex);
    return;
  }
  emit('move', {
    item: itemOf(to, event.item.dataset.key),
    from: from?.key,
    to: to?.key,
    oldIndex: event.oldIndex,
    newIndex: event.newIndex,
  });
}

function countLabel(column) {
  const total = column.total ?? column.items.length;
  return `${total} ${total === 1 ? 'item' : 'items'}`;
}
</script>

<template>
  <div class="e-kanban" :class="{ 'e-kanban--fixed': !!height }" :style="boardStyle">
    <section
      v-for="column in columns"
      :key="column.key"
      class="e-kanban__column"
      :class="dropState(column)"
      :data-column-key="column.key"
      :aria-labelledby="`${boardId}-${column.key}`"
      :aria-busy="!!column.loading"
    >
      <header class="e-kanban__header">
        <EIcon v-if="column.icon" :icon="column.icon" size="small" class="e-kanban__icon" aria-hidden="true" />
        <h2 :id="`${boardId}-${column.key}`" class="e-kanban__title">{{ column.title }}</h2>
        <span class="e-kanban__count">
          <span aria-hidden="true">{{ column.total ?? column.items.length }}</span>
          <span class="e-kanban__sr">{{ countLabel(column) }}</span>
        </span>
        <div v-if="$slots['column-actions']" class="e-kanban__actions">
          <slot name="column-actions" :column="column" />
        </div>
      </header>

      <div class="e-kanban__body">
        <ul v-if="column.loading && !column.items.length" class="e-kanban__list" aria-hidden="true">
          <li v-for="index in skeletonCount" :key="index" class="e-kanban__skeleton">
            <ESkeleton height="0.875rem" width="40%" />
            <ESkeleton height="1rem" width="85%" />
            <ESkeleton height="0.75rem" width="60%" />
          </li>
        </ul>

        <VueDraggable
          v-else
          v-model="column.items"
          tag="ul"
          class="e-kanban__list"
          :data-column="column.key"
          :disabled="!draggable"
          :sort="sortable"
          draggable=".e-kanban__item"
          filter=".e-kanban__item--locked"
          :prevent-on-filter="false"
          :group="boardId"
          :animation="animation"
          ghost-class="e-kanban__item--ghost"
          chosen-class="e-kanban__item--chosen"
          :on-start="onStart"
          :on-move="onMove"
          :on-end="onEnd"
        >
          <li
            v-for="item in column.items"
            :key="item[itemKey]"
            class="e-kanban__item"
            :class="isLocked(item, column) ? 'e-kanban__item--locked' : 'e-kanban__item--draggable'"
            :data-key="item[itemKey]"
          >
            <slot name="card" :item="item" :column="column" />
          </li>
          <!-- Dentro da lista (e fora do `draggable` do Sortable): a coluna vazia continua sendo alvo pra soltar. -->
          <li v-if="!column.items.length" class="e-kanban__empty">
            <slot name="empty" :column="column">{{ emptyText }}</slot>
          </li>
        </VueDraggable>

        <EButton
          v-if="column.hasMore && column.items.length"
          class="e-kanban__more"
          :label="loadMoreLabel"
          type="secondary"
          ghost
          size="small"
          :loading="!!column.loading"
          @click="emit('load-more', column.key)"
        />
      </div>
    </section>
  </div>
</template>

<style lang="scss" scoped>
.e-kanban {
  display: flex;
  gap: var(--e-space-4);
  align-items: flex-start;
  overflow-x: auto;
  overscroll-behavior-x: contain;
  padding-bottom: var(--e-space-2);
  scroll-snap-type: x mandatory;

  &--fixed {
    height: var(--e-kanban-height);
    align-items: stretch;
  }
}

.e-kanban__column {
  display: flex;
  flex-direction: column;
  flex: 1 0 var(--e-kanban-column-min-width);
  min-width: var(--e-kanban-column-min-width);
  max-width: 420px;
  min-height: 0;
  background: var(--e-color-bg);
  border: 1px solid var(--e-color-border);
  border-radius: var(--e-radius-lg);
  scroll-snap-align: start;

  // Uma coluna por vez no celular, com a borda da próxima aparecendo (sinal de que dá pra rolar).
  @media (max-width: 640px) {
    flex-basis: 85%;
    min-width: 85%;
  }
}

.e-kanban__header {
  display: flex;
  align-items: center;
  gap: var(--e-space-2);
  padding: var(--e-space-3) var(--e-space-3) var(--e-space-2) var(--e-space-4);
  min-height: 48px;
}

.e-kanban__icon {
  color: var(--e-color-text-secondary);
}

.e-kanban__title {
  margin: 0;
  font-size: var(--e-font-size-sm);
  font-weight: var(--e-font-weight-semibold);
  color: var(--e-color-text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.e-kanban__count {
  flex: 0 0 auto;
  min-width: 1.5rem;
  padding: 0 var(--e-space-2);
  border-radius: var(--e-radius-full);
  background: var(--e-color-surface-hover);
  color: var(--e-color-text-secondary);
  font-size: var(--e-font-size-xs);
  font-weight: var(--e-font-weight-semibold);
  font-variant-numeric: tabular-nums;
  line-height: 1.5rem;
  text-align: center;
}

// Texto só pra leitor de tela (o número visível sozinho não diz o que conta).
.e-kanban__sr {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
}

.e-kanban__actions {
  display: flex;
  align-items: center;
  gap: var(--e-space-1);
  margin-left: auto;
}

.e-kanban__body {
  display: flex;
  flex-direction: column;
  gap: var(--e-space-2);
  padding: 0 var(--e-space-2) var(--e-space-2);
  min-height: 0;

  .e-kanban--fixed & {
    flex: 1 1 auto;
    overflow-y: auto;
    overscroll-behavior: contain;
  }

  // Com altura fixa, os filhos não podem encolher pra caber: a lista encolheria e os cards vazariam
  // por cima do "Load more" (que ficaria escondido embaixo deles) em vez de a coluna rolar.
  > * {
    flex-shrink: 0;
  }
}

.e-kanban__list {
  display: flex;
  flex-direction: column;
  gap: var(--e-space-2);
  margin: 0;
  padding: 0;
  list-style: none;
  min-height: var(--e-space-2);

  // Altura fixa: a lista ocupa a coluna toda, então soltar em qualquer ponto dela funciona.
  .e-kanban--fixed & {
    flex-grow: 1;
  }
}

.e-kanban__column--drop-allowed {
  border-color: var(--e-color-primary);
  box-shadow: 0 0 0 1px var(--e-color-primary);
}

.e-kanban__column--drop-blocked {
  opacity: 0.45;
}

.e-kanban__item--draggable {
  cursor: grab;
  touch-action: manipulation;

  &:active {
    cursor: grabbing;
  }
}

.e-kanban__item--ghost {
  opacity: 0.4;
}

.e-kanban__item--chosen {
  box-shadow: var(--e-shadow-md);
}

.e-kanban__skeleton {
  display: flex;
  flex-direction: column;
  gap: var(--e-space-2);
  padding: var(--e-space-3);
  background: var(--e-color-surface);
  border: 1px solid var(--e-color-border);
  border-radius: var(--e-radius-md);
}

.e-kanban__empty {
  padding: var(--e-space-6) var(--e-space-3);
  border: 1px dashed var(--e-color-border);
  border-radius: var(--e-radius-md);
  color: var(--e-color-text-secondary);
  font-size: var(--e-font-size-sm);
  text-align: center;
}

.e-kanban__more {
  align-self: stretch;
}
</style>
