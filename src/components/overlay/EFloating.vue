<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue';

/**
 * EFloating — painel fixo na tela (ex.: um relógio, um mini player) que o usuário arrasta pra onde
 * quiser. Começa encostado num canto (`anchor`, a `offset` px das bordas) e, depois de arrastado, fica
 * onde foi solto — sempre inteiro dentro da janela (ao redimensionar a janela ou o conteúdo crescer,
 * ele é empurrado pra dentro). Com `storage-key`, a posição é lembrada no `localStorage`.
 *
 * Arrasta com mouse/toque pela alça ou por qualquer parte do painel que não seja interativa (botão,
 * link, campo). A alça é o slot-prop `handle` — espalhe com `v-bind` num elemento: ela recebe foco e
 * move pelo teclado (setas; com Shift anda mais), Home ou duplo clique devolvem ao canto inicial.
 * Fica abaixo de modais, menus e toasts (`--e-z-sticky`).
 *
 * @example
 * <EFloating storage-key="app.clock" label="Move clock">
 *   <template #default="{ handle }">
 *     <div class="clock">
 *       <span v-bind="handle"><EIcon icon="drag_indicator" /></span>
 *       ...
 *     </div>
 *   </template>
 * </EFloating>
 */
const props = defineProps({
  /**
   * Canto onde o painel começa (e pra onde volta no Home/duplo clique).
   * @values 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left'
   */
  anchor: {
    type: String,
    default: 'bottom-right',
    validator: (value) => ['bottom-right', 'bottom-left', 'top-right', 'top-left'].includes(value),
  },

  /** Distância (px) das bordas no canto inicial. */
  offset: {
    type: Number,
    default: 20,
  },

  /** Chave do `localStorage` pra lembrar a posição. Vazio = não lembra. */
  storageKey: {
    type: String,
    default: '',
  },

  /** Texto acessível da alça (ex.: "Move clock"). */
  label: {
    type: String,
    default: 'Move',
  },

  /** Instrução de teclado lida pelo leitor de tela na alça. */
  hint: {
    type: String,
    default: 'Use the arrow keys to move it; Home puts it back in the corner.',
  },

  /** Quanto a alça anda por seta (px); com Shift, 4x. */
  step: {
    type: Number,
    default: 16,
  },
});

// Distância mínima das bordas enquanto arrasta.
const EDGE = 8;
const INTERACTIVE = 'button, a, input, textarea, select, label, [role="button"], [role="menuitem"], [contenteditable]';
const hintId = `e-floating-hint-${Math.random().toString(36).slice(2, 9)}`;

const root = ref(null);
// null = encostado no canto (via CSS); { x, y } = left/top em px depois de mover.
const position = ref(null);
const dragging = ref(false);
let drag = null;

const style = computed(() => {
  if (position.value) return { left: `${position.value.x}px`, top: `${position.value.y}px` };
  const [vertical, horizontal] = props.anchor.split('-');
  return { [vertical]: `${props.offset}px`, [horizontal]: `${props.offset}px` };
});

function clamp({ x, y }) {
  const { width, height } = root.value.getBoundingClientRect();
  const maxX = Math.max(EDGE, window.innerWidth - width - EDGE);
  const maxY = Math.max(EDGE, window.innerHeight - height - EDGE);
  return { x: Math.round(Math.min(Math.max(x, EDGE), maxX)), y: Math.round(Math.min(Math.max(y, EDGE), maxY)) };
}

function currentPosition() {
  if (position.value) return position.value;
  const rect = root.value.getBoundingClientRect();
  return { x: rect.left, y: rect.top };
}

function moveTo(point) {
  position.value = clamp(point);
}

function onPointerDown(event) {
  if (event.button !== 0 || !root.value) return;
  const target = event.target;
  const onHandle = target.closest('[data-e-floating-handle]');
  if (!onHandle && target.closest(INTERACTIVE)) return;
  const start = currentPosition();
  drag = { pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, origin: start };
  dragging.value = true;
  root.value.setPointerCapture?.(event.pointerId);
  event.preventDefault();
}

function onPointerMove(event) {
  if (!drag || event.pointerId !== drag.pointerId) return;
  moveTo({ x: drag.origin.x + event.clientX - drag.startX, y: drag.origin.y + event.clientY - drag.startY });
}

function onPointerUp(event) {
  if (!drag || event.pointerId !== drag.pointerId) return;
  root.value?.releasePointerCapture?.(event.pointerId);
  drag = null;
  dragging.value = false;
  save();
}

function onHandleKeydown(event) {
  const distance = props.step * (event.shiftKey ? 4 : 1);
  const moves = {
    ArrowLeft: [-distance, 0],
    ArrowRight: [distance, 0],
    ArrowUp: [0, -distance],
    ArrowDown: [0, distance],
  };
  if (event.key === 'Home') {
    event.preventDefault();
    reset();
    return;
  }
  const delta = moves[event.key];
  if (!delta) return;
  event.preventDefault();
  const from = currentPosition();
  moveTo({ x: from.x + delta[0], y: from.y + delta[1] });
  save();
}

/** Volta pro canto inicial e esquece a posição lembrada. */
function reset() {
  position.value = null;
  save();
}

function save() {
  if (!props.storageKey) return;
  try {
    if (position.value) window.localStorage.setItem(props.storageKey, JSON.stringify(position.value));
    else window.localStorage.removeItem(props.storageKey);
  } catch {
    // Sem armazenamento (aba anônima etc.): a posição só não é lembrada.
  }
}

function restore() {
  if (!props.storageKey) return;
  try {
    const saved = JSON.parse(window.localStorage.getItem(props.storageKey));
    if (Number.isFinite(saved?.x) && Number.isFinite(saved?.y)) moveTo(saved);
  } catch {
    // Valor inválido ou sem armazenamento: fica no canto.
  }
}

// Janela menor ou conteúdo maior: empurra pra dentro (sem gravar — a janela pode voltar ao tamanho).
function keepInside() {
  if (position.value && root.value) position.value = clamp(position.value);
}

const handle = computed(() => ({
  'data-e-floating-handle': '',
  tabindex: 0,
  role: 'button',
  'aria-label': props.label,
  'aria-describedby': hintId,
  class: 'e-floating__handle',
  onKeydown: onHandleKeydown,
  onDblclick: reset,
}));

let resizeObserver = null;

onMounted(async () => {
  await nextTick();
  restore();
  window.addEventListener('resize', keepInside);
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(keepInside);
    resizeObserver.observe(root.value);
  }
});

onBeforeUnmount(() => {
  window.removeEventListener('resize', keepInside);
  resizeObserver?.disconnect();
});

defineExpose({ reset });
</script>

<template>
  <div
    ref="root"
    class="e-floating"
    :class="{ 'e-floating--dragging': dragging }"
    :style="style"
    @pointerdown="onPointerDown"
    @pointermove="onPointerMove"
    @pointerup="onPointerUp"
    @pointercancel="onPointerUp"
  >
    <slot :handle="handle" :dragging="dragging" :reset="reset" />
    <span :id="hintId" class="e-floating__hint">{{ hint }}</span>
  </div>
</template>

<style lang="scss" scoped>
.e-floating {
  position: fixed;
  z-index: var(--e-z-sticky);
  // Sem seleção de texto nem rolagem da página enquanto arrasta no toque.
  touch-action: none;
  user-select: none;
}

.e-floating--dragging {
  cursor: grabbing;
}

:slotted(.e-floating__handle) {
  cursor: grab;

  &:focus-visible {
    outline: 2px solid var(--e-color-primary-border);
    outline-offset: 2px;
  }
}

.e-floating--dragging :slotted(.e-floating__handle) {
  cursor: grabbing;
}

.e-floating__hint {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
}
</style>
