<script setup>
import { computed, nextTick, ref, useId, watch } from 'vue';
import EIcon from '../icon/EIcon.vue';

/**
 * ETabs — abas (padrão WAI-ARIA "tabs" com ativação automática): `role="tablist"`/`tab`/`tabpanel`,
 * só a aba ativa entra no Tab (tabindex móvel) e as setas ←/→, Home e End trocam de aba (pulando as
 * desabilitadas). O conteúdo de cada aba é o slot com o nome do `key` (`#comments`, ...) e só o da aba
 * ativa é renderizado.
 *
 * `v-model` é o `key` da aba ativa — sem valor (ou com um `key` que não existe/está desabilitado), fica a
 * primeira habilitada. Pra lembrar a aba na URL, quem usa liga o `v-model` numa query da rota.
 *
 * Cada aba: `{ key, label, icon?, count?, countTone?, disabled? }` — `count` (número ou texto curto, ex.
 * `"2/5"`) aparece numa pílula ao lado do rótulo (e é lido junto pelo leitor de tela); `countTone`
 * (`warning`/`danger`/`success`) pinta a pílula quando o número pede atenção — a cor é só reforço, o
 * conteúdo da aba precisa dizer o porquê.
 *
 * @example
 * <ETabs v-model="tab" label="Detalhes da tarefa" :tabs="[{ key: 'comments', label: 'Comentários', count: 3 }, { key: 'history', label: 'Histórico' }]">
 *   <template #comments>...</template>
 *   <template #history>...</template>
 * </ETabs>
 */
const props = defineProps({
  /** Abas: `{ key: string, label: string, icon?: string, count?: number|string, countTone?: 'warning'|'danger'|'success', disabled?: boolean }`. */
  tabs: {
    type: Array,
    default: () => [],
  },

  /** Nome acessível da lista de abas (`aria-label` do `tablist`). */
  label: {
    type: String,
    default: '',
  },
});

const model = defineModel({ type: String, default: null });

const COUNT_TONES = ['warning', 'danger', 'success'];

const baseId = useId();
const tabRefs = ref({});

const enabled = computed(() => props.tabs.filter((tab) => !tab.disabled));
const active = computed(() => {
  const found = enabled.value.find((tab) => tab.key === model.value);
  return (found || enabled.value[0])?.key ?? null;
});

// Mantém o v-model coerente com a aba realmente mostrada (ex.: valor inválido vindo da URL).
watch(
  active,
  (key) => {
    if (key !== null && key !== model.value) model.value = key;
  },
  { immediate: true },
);

const tabId = (key) => `${baseId}-tab-${key}`;
const panelId = (key) => `${baseId}-panel-${key}`;

function select(tab) {
  if (tab.disabled) return;
  model.value = tab.key;
}

async function onKeydown(event) {
  const list = enabled.value;
  if (!list.length) return;
  const index = list.findIndex((tab) => tab.key === active.value);
  let next = null;
  if (event.key === 'ArrowRight') next = list[(index + 1) % list.length];
  else if (event.key === 'ArrowLeft') next = list[(index - 1 + list.length) % list.length];
  else if (event.key === 'Home') next = list[0];
  else if (event.key === 'End') next = list[list.length - 1];
  if (!next) return;
  event.preventDefault();
  model.value = next.key;
  await nextTick();
  tabRefs.value[next.key]?.focus();
}
</script>

<template>
  <div class="e-tabs">
    <div class="e-tabs__list" role="tablist" :aria-label="label || undefined" @keydown="onKeydown">
      <button
        v-for="tab in tabs"
        :id="tabId(tab.key)"
        :key="tab.key"
        :ref="(el) => (tabRefs[tab.key] = el)"
        type="button"
        role="tab"
        class="e-tabs__tab"
        :class="{ 'e-tabs__tab--active': tab.key === active }"
        :aria-selected="tab.key === active"
        :aria-controls="panelId(tab.key)"
        :tabindex="tab.key === active ? 0 : -1"
        :disabled="tab.disabled"
        @click="select(tab)"
      >
        <EIcon v-if="tab.icon" :icon="tab.icon" size="small" aria-hidden="true" />
        <span>{{ tab.label }}</span>
        <span
          v-if="tab.count !== undefined && tab.count !== null"
          class="e-tabs__count"
          :class="COUNT_TONES.includes(tab.countTone) && `e-tabs__count--${tab.countTone}`"
        >
          {{ tab.count }}
        </span>
      </button>
    </div>

    <div
      v-if="active !== null"
      :id="panelId(active)"
      class="e-tabs__panel"
      role="tabpanel"
      :aria-labelledby="tabId(active)"
      tabindex="0"
    >
      <slot :name="active" />
    </div>
  </div>
</template>

<style lang="scss" scoped>
.e-tabs__list {
  display: flex;
  gap: var(--e-space-1);
  // Só rola na horizontal (muitas abas). Com overflow-x: auto o eixo y vira auto também: fica hidden,
  // e nada pode passar da borda de baixo (o indicador fica dentro da lista).
  overflow-x: auto;
  overflow-y: hidden;
  border-bottom: 1px solid var(--e-color-border);
  scrollbar-width: thin;
}

.e-tabs__tab {
  position: relative;
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  gap: var(--e-space-2);
  padding: var(--e-space-3) var(--e-space-4);
  border: 0;
  border-radius: var(--e-radius-md) var(--e-radius-md) 0 0;
  background: transparent;
  font: inherit;
  font-size: var(--e-font-size-sm);
  font-weight: var(--e-font-weight-medium);
  color: var(--e-color-text-secondary);
  cursor: pointer;
  touch-action: manipulation;
  transition:
    color 0.15s var(--e-ease, ease),
    background-color 0.15s var(--e-ease, ease);

  // Indicador da aba ativa, encostado na linha da lista (por dentro: fora dela geraria scroll vertical).
  &::after {
    content: '';
    position: absolute;
    inset: auto var(--e-space-2) 0;
    height: 2px;
    border-radius: 2px 2px 0 0;
    background: transparent;
  }

  &:hover:not(:disabled) {
    color: var(--e-color-text);
    background: var(--e-color-surface-hover);
  }

  &:focus-visible {
    outline: 2px solid var(--e-color-primary-border);
    outline-offset: -2px;
  }

  &:disabled {
    cursor: not-allowed;
    opacity: 0.5;
  }

  &--active {
    color: var(--e-color-text);
    font-weight: var(--e-font-weight-semibold);

    &::after {
      background: var(--e-color-primary);
    }
  }
}

.e-tabs__count {
  min-width: 1.25rem;
  padding: 0 var(--e-space-1);
  border-radius: var(--e-radius-full);
  background: var(--e-color-surface-hover);
  font-size: var(--e-font-size-xs);
  font-variant-numeric: tabular-nums;
  text-align: center;
  color: var(--e-color-text-secondary);

  // Fundo no tom e texto na cor normal: legível nos dois temas.
  @each $tone in warning, danger, success {
    &--#{$tone} {
      background: var(--e-color-#{$tone}-subtle);
      box-shadow: inset 0 0 0 1px var(--e-color-#{$tone});
      color: var(--e-color-text);
    }
  }
}

.e-tabs__panel {
  padding-top: var(--e-space-5);

  &:focus-visible {
    outline: 2px solid var(--e-color-primary-border);
    outline-offset: 4px;
    border-radius: var(--e-radius-sm);
  }
}

@media (prefers-reduced-motion: reduce) {
  .e-tabs__tab {
    transition: none;
  }
}
</style>
