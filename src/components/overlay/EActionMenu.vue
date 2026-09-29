<script setup>
import { computed, nextTick, onBeforeUnmount, ref, useId, useTemplateRef } from 'vue';
import EButton from '../button/EButton.vue';
import EIcon from '../icon/EIcon.vue';

/**
 * EActionMenu — botão "..." que abre um menu de ações (o "kebab/meatball menu"
 * de tabelas como Stripe/GitHub). Pensado pras ações secundárias de uma linha
 * do `ETable` (ver prop `extraActions` lá), mas genérico: serve pra qualquer
 * lista curta de ações que não merece um botão próprio sempre visível.
 *
 * Teleporta o menu pro `<body>` e calcula a posição em JS, pelo mesmo motivo
 * do `ETooltip` (ver javadoc lá): a coluna de ações do `ETable` é `sticky` e
 * o container da tabela tem `overflow` — um menu `position: absolute`
 * ancorado ali ficaria cortado/atrás de outras linhas. Abre alinhado à borda
 * direita do botão, pra baixo; se não couber embaixo, abre pra cima. Como o
 * `ETooltip`, não acompanha scroll/resize com o menu aberto — fecha nesses
 * casos (mais simples e previsível que reposicionar).
 *
 * Acessibilidade (padrão WAI-ARIA "menu button"): botão com
 * `aria-haspopup`/`aria-expanded`; ao abrir, o foco vai pro primeiro item
 * habilitado; ↑/↓ circulam, Home/End vão pras pontas, Enter/Espaço ativam,
 * Esc fecha devolvendo o foco pro botão, Tab ou clique fora fecham.
 *
 * `items`: `{ label, icon?, onClick, disabled?, disabledReason?, danger? }[]`
 * — ou `{ divider: true }` pra uma linha separadora.
 *
 * Com `button-label`, o gatilho vira um botão com texto e seta (ex.: "Actions ▾"), pras ações da tela
 * inteira no cabeçalho (slot `#actions` do `EHeader`) — sem ele, continua o "..." de linha de tabela.
 *
 * @example
 * <EActionMenu
 *   :items="[
 *     { label: 'Clonar', icon: 'content_copy', onClick: () => clone(item) },
 *     { divider: true },
 *     { label: 'Arquivar', icon: 'archive', onClick: () => archive(item) },
 *   ]"
 * />
 *
 * @example Botão com texto (ações da página)
 * <EActionMenu button-label="Actions" :items="[{ label: 'Cancel task', icon: 'cancel', danger: true, onClick: cancel }]" />
 */
const props = defineProps({
  /** Itens do menu — ver formato no topo. */
  items: {
    type: Array,
    required: true,
  },

  /** Cabeçalho (discreto) exibido acima dos itens. Passe string vazia pra esconder. */
  title: {
    type: String,
    default: 'Ações',
  },

  /** Texto acessível (e `title` nativo) do botão "...". */
  label: {
    type: String,
    default: 'Mais ações',
  },

  /** Ícone do botão. */
  icon: {
    type: String,
    default: 'more_horiz',
  },

  /**
   * Texto do botão: vira um botão contornado com texto e seta (em vez do "..."), pro cabeçalho da página.
   * Vazio = o botão de ícone de sempre.
   */
  buttonLabel: {
    type: String,
    default: '',
  },
  /** Com `buttonLabel`: ícone (Material Symbols) antes do texto. */
  buttonIcon: {
    type: String,
    default: '',
  },
  /** Desabilita o botão (o menu não abre). */
  disabled: {
    type: Boolean,
    default: false,
  },
});

// Mesmo valor de `--e-space-1` (4px) — distância entre o botão e o menu.
const GAP = 4;

const menuId = useId();
const open = ref(false);
const position = ref({ top: 0, left: 0 });
const triggerRef = useTemplateRef('trigger');
const menuRef = useTemplateRef('menu');

// Sem nenhum item de ação (só divisores, ou lista vazia), o botão nem aparece.
const hasActions = computed(() => props.items.some((item) => !item.divider));

const actionIndexes = computed(() =>
  props.items.map((item, index) => (!item.divider && !item.disabled ? index : null)).filter((index) => index !== null),
);

function triggerButton() {
  return triggerRef.value?.querySelector('button');
}

function itemButtons() {
  return Array.from(menuRef.value?.querySelectorAll('[role="menuitem"]') ?? []);
}

function updatePosition() {
  const trigger = triggerRef.value?.getBoundingClientRect();
  const menu = menuRef.value?.getBoundingClientRect();
  if (!trigger || !menu) return;

  const fitsBelow = trigger.bottom + GAP + menu.height <= window.innerHeight;
  const top = fitsBelow ? trigger.bottom + GAP : Math.max(GAP, trigger.top - GAP - menu.height);
  const left = Math.max(GAP, trigger.right - menu.width);

  position.value = { top, left };
}

async function openMenu() {
  if (props.disabled || open.value) return;

  open.value = true;
  await nextTick();
  updatePosition();
  focusItem(0);

  document.addEventListener('pointerdown', onPointerDownOutside, true);
  window.addEventListener('scroll', closeMenu, true);
  window.addEventListener('resize', closeMenu);
}

function closeMenu({ restoreFocus = false } = {}) {
  if (!open.value) return;

  open.value = false;
  document.removeEventListener('pointerdown', onPointerDownOutside, true);
  window.removeEventListener('scroll', closeMenu, true);
  window.removeEventListener('resize', closeMenu);

  if (restoreFocus === true) triggerButton()?.focus();
}

function toggleMenu() {
  if (open.value) closeMenu();
  else openMenu();
}

function onPointerDownOutside(event) {
  if (menuRef.value?.contains(event.target) || triggerRef.value?.contains(event.target)) return;
  closeMenu();
}

// `position` é a posição dentro de `actionIndexes` (só itens clicáveis), não o índice em `items`.
function focusItem(position) {
  const count = actionIndexes.value.length;
  if (count === 0) {
    menuRef.value?.focus();
    return;
  }
  const wrapped = ((position % count) + count) % count;
  const buttons = itemButtons();
  const target = buttons.find((button) => Number(button.dataset.index) === actionIndexes.value[wrapped]);
  target?.focus();
}

function currentPosition() {
  const index = Number(document.activeElement?.dataset?.index);
  return actionIndexes.value.indexOf(index);
}

function onMenuKeydown(event) {
  const keyActions = {
    ArrowDown: () => focusItem(currentPosition() + 1),
    ArrowUp: () => focusItem(currentPosition() - 1),
    Home: () => focusItem(0),
    End: () => focusItem(actionIndexes.value.length - 1),
    Escape: () => closeMenu({ restoreFocus: true }),
    Tab: () => closeMenu(),
  };

  const action = keyActions[event.key];
  if (!action) return;
  if (event.key !== 'Tab') event.preventDefault();
  action();
}

function onTriggerKeydown(event) {
  if (event.key === 'ArrowDown') {
    event.preventDefault();
    openMenu();
  }
}

function selectItem(item) {
  if (item.disabled) return;
  closeMenu({ restoreFocus: true });
  item.onClick?.();
}

onBeforeUnmount(() => closeMenu());
</script>

<template>
  <span v-if="hasActions" ref="trigger" class="e-action-menu" @keydown="onTriggerKeydown">
    <EButton
      v-if="buttonLabel"
      :label="buttonLabel"
      :prepend-icon="buttonIcon"
      :suffix-icon="open ? 'expand_less' : 'expand_more'"
      type="primary"
      outlined
      :disabled="disabled"
      aria-haspopup="menu"
      :aria-expanded="open"
      :aria-controls="open ? menuId : undefined"
      @click="toggleMenu"
    />
    <EButton
      v-else
      :icon="icon"
      :label="label"
      :title="label"
      ghost
      rounded
      size="small"
      class="e-row-action-btn"
      :disabled="disabled"
      aria-haspopup="menu"
      :aria-expanded="open"
      :aria-controls="open ? menuId : undefined"
      @click="toggleMenu"
    />

    <Teleport to="body">
      <div
        v-if="open"
        :id="menuId"
        ref="menu"
        role="menu"
        tabindex="-1"
        :aria-label="title || label"
        class="e-action-menu__panel"
        :style="{ top: `${position.top}px`, left: `${position.left}px` }"
        @keydown="onMenuKeydown"
      >
        <div v-if="title" class="e-action-menu__title" aria-hidden="true">{{ title }}</div>

        <template v-for="(item, index) in items" :key="index">
          <hr v-if="item.divider" class="e-action-menu__divider" role="separator" />
          <button
            v-else
            type="button"
            role="menuitem"
            tabindex="-1"
            class="e-action-menu__item"
            :class="{ 'e-action-menu__item--danger': item.danger }"
            :data-index="index"
            :aria-disabled="item.disabled || undefined"
            :title="item.disabled ? item.disabledReason : undefined"
            @click="selectItem(item)"
          >
            <EIcon v-if="item.icon" :icon="item.icon" size="small" class="e-action-menu__item-icon" />
            <span>{{ item.label }}</span>
          </button>
        </template>
      </div>
    </Teleport>
  </span>
</template>

<style lang="scss" scoped>
.e-action-menu {
  display: inline-flex;
}

.e-action-menu__panel {
  position: fixed;
  z-index: var(--e-z-dropdown);
  min-width: 180px;
  padding: var(--e-space-1);
  border: 1px solid var(--e-color-border);
  border-radius: var(--e-radius-md);
  background: var(--e-color-surface-raised);
  box-shadow: var(--e-shadow-lg);

  &:focus {
    outline: none;
  }
}

.e-action-menu__title {
  padding: var(--e-space-1) var(--e-space-2);
  color: var(--e-color-text-secondary);
  font-size: var(--e-font-size-xs);
  font-weight: var(--e-font-weight-medium);
}

.e-action-menu__divider {
  margin: var(--e-space-1) 0;
  border: none;
  border-top: 1px solid var(--e-color-border);
}

.e-action-menu__item {
  display: flex;
  align-items: center;
  gap: var(--e-space-2);
  width: 100%;
  padding: var(--e-space-2);
  border: none;
  border-radius: var(--e-radius-sm);
  background: transparent;
  color: var(--e-color-text);
  font: inherit;
  font-size: var(--e-font-size-sm);
  text-align: left;
  white-space: nowrap;
  cursor: pointer;

  &:hover,
  &:focus-visible {
    background: var(--e-color-surface-hover);
    outline: none;
  }

  &[aria-disabled='true'] {
    color: var(--e-color-text-disabled);
    cursor: not-allowed;

    &:hover {
      background: transparent;
    }
  }
}

.e-action-menu__item--danger:not([aria-disabled='true']) {
  color: var(--e-color-danger);

  &:hover,
  &:focus-visible {
    background: var(--e-color-danger-subtle);
  }
}

.e-action-menu__item-icon {
  flex: 0 0 auto;
  color: inherit;
}
</style>
