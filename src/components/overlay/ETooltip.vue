<script setup>
import { ref, useId, useTemplateRef } from 'vue';

/**
 * ETooltip — bolha de texto flutuante que aparece no hover/foco do conteúdo
 * passado pelo slot padrão, no lugar do `title` nativo do navegador (que é
 * lento pra aparecer, não segue o visual da lib e não tem transição).
 *
 * **Teleporta pro `<body>`** (`<Teleport>`, mesma abordagem do `EActionMenu`) —
 * todo o resto dos popovers hand-rolled (`ESelect`, `EInputDate`, o
 * `.nav-flyout` do `ESidebarMenu`) usa `position: absolute` ancorado num
 * ancestral posicionado, sem portal. Isso não bastava aqui: um ancestral com
 * `position: sticky`/`fixed` sempre cria um novo stacking context (mesmo com
 * `z-index: auto`), então o `z-index` da bolha ficaria preso dentro desse
 * contexto — e qualquer irmão declarado depois no DOM (ex.: a área de
 * conteúdo do `ELayoutAuthenticated`, irmã flex do `ESidebarMenu`, que é
 * `position: sticky`) pintaria por cima da bolha inteira, mesmo com
 * `overflow` correto em todo mundo. Teleportar pro `<body>` e calcular a
 * posição em JS (`getBoundingClientRect()` do próprio wrapper, recalculado a
 * cada exibição) evita esse problema de raiz, em vez de depender de nenhum
 * ancestral específico não ter `overflow`/stacking context próprio.
 *
 * O wrapper que este componente renderiza em volta do slot é `display:
 * block` (preenche a largura do pai, como a maioria dos gatilhos reais —
 * um item de menu, um botão de ação) — não é `inline`/`inline-block`, então
 * não é a melhor escolha pra envolver texto corrido no meio de uma frase. A
 * posição é recalculada só ao mostrar a bolha (no `mouseenter`/`focusin`) —
 * não fica escutando `scroll`/`resize` enquanto está visível, então mover a
 * janela com o tooltip já aberto pode deixá-lo levemente desalinhado até a
 * próxima vez que abrir.
 *
 * Slot padrão escopado: recebe `{ describedBy }`, o `id` da bolha quando
 * ela está habilitada (`undefined` se `disabled`) — repasse pro
 * `aria-describedby` do elemento real dentro do slot, mesmo contrato de
 * `describedBy`/`invalid` que o `EInputWrapper` já usa.
 *
 * @example
 * <ETooltip text="Usuários" placement="right" :disabled="!collapsed">
 *   <template #default="{ describedBy }">
 *     <button :aria-describedby="describedBy">...</button>
 *   </template>
 * </ETooltip>
 */
const props = defineProps({
  /** Texto mostrado dentro da bolha. */
  text: {
    type: String,
    required: true,
  },
  /** De qual lado do conteúdo a bolha aparece. */
  placement: {
    type: String,
    default: 'top',
    validator: (value) => ['top', 'right', 'bottom', 'left'].includes(value),
  },
  /** Desliga o tooltip por completo (não mostra nada, nem no hover/foco). */
  disabled: {
    type: Boolean,
    default: false,
  },
});

// Mesmo valor de `--e-space-2` (0.5rem = 8px, considerando a raiz padrão de
// 16px) — não dá pra ler um token CSS de dentro do JS, então fica repetido
// aqui como constante, só pro cálculo de posição da bolha.
const GAP = 8;

const tooltipId = useId();
const visible = ref(false);
const position = ref({ top: 0, left: 0 });
const wrapperRef = useTemplateRef('wrapper');

function updatePosition() {
  const rect = wrapperRef.value?.getBoundingClientRect();
  if (!rect) return;

  const byPlacement = {
    top: { top: rect.top - GAP, left: rect.left + rect.width / 2 },
    bottom: { top: rect.bottom + GAP, left: rect.left + rect.width / 2 },
    left: { top: rect.top + rect.height / 2, left: rect.left - GAP },
    right: { top: rect.top + rect.height / 2, left: rect.right + GAP },
  };
  position.value = byPlacement[props.placement];
}

function show() {
  if (props.disabled) return;
  updatePosition();
  visible.value = true;
}

function hide() {
  visible.value = false;
}
</script>

<template>
  <span ref="wrapper" class="e-tooltip" @mouseenter="show" @mouseleave="hide" @focusin="show" @focusout="hide">
    <slot :described-by="disabled ? undefined : tooltipId" />

    <Teleport to="body">
      <span
        v-if="!disabled"
        :id="tooltipId"
        role="tooltip"
        class="e-tooltip__bubble"
        :class="[`e-tooltip__bubble--${placement}`, { 'e-tooltip__bubble--visible': visible }]"
        :style="{ top: `${position.top}px`, left: `${position.left}px` }"
      >
        {{ text }}
      </span>
    </Teleport>
  </span>
</template>

<style lang="scss" scoped>
.e-tooltip {
  display: block;
}

.e-tooltip__bubble {
  position: fixed;
  z-index: var(--e-z-tooltip);
  padding: var(--e-space-1) var(--e-space-2);
  border-radius: var(--e-radius-sm);
  background: var(--e-color-surface-raised);
  color: var(--e-color-text);
  box-shadow: var(--e-shadow-md);
  font-size: var(--e-font-size-xs);
  line-height: var(--e-line-height-normal);
  // Texto curto fica numa linha; um longo quebra em até 18rem.
  width: max-content;
  max-width: 18rem;
  white-space: normal;
  opacity: 0;
  pointer-events: none;
  transition: opacity var(--e-transition-fast);
}

.e-tooltip__bubble--visible {
  opacity: 1;
}

// `top`/`left` (em px, calculados em JS) marcam um único ponto de ancoragem
// por posicionamento (ex.: centro horizontal + `GAP` acima do gatilho, pro
// `top`) — o `transform` de cada variante só alinha a própria caixa da
// bolha em torno desse ponto (canto, borda ou centro, conforme o lado).
.e-tooltip__bubble--top {
  transform: translate(-50%, -100%);
}

.e-tooltip__bubble--bottom {
  transform: translate(-50%, 0);
}

.e-tooltip__bubble--left {
  transform: translate(-100%, -50%);
}

.e-tooltip__bubble--right {
  transform: translate(0, -50%);
}
</style>
