<script setup>
import { computed, inject, useId } from 'vue';
import EIcon from '../icon/EIcon.vue';

/**
 * EAccordionItem — uma seção de um `EAccordion`: cabeçalho clicável
 * (`title` + `description` opcional + seta) e o conteúdo (slot padrão) que
 * abre/fecha com uma transição de altura. Só funciona dentro de um
 * `EAccordion`, que controla qual item está aberto.
 *
 * O cabeçalho é um `<button>` (com `aria-expanded`/`aria-controls`) dentro
 * de um heading. Como um controle interativo não pode ficar dentro de outro
 * `<button>`, um checkbox/switch/ação que precise aparecer no cabeçalho vai
 * no slot `#prepend` (à esquerda) ou `#append` (à direita) — ficam ao lado
 * do botão, não dentro dele, e clicar neles não abre/fecha o item.
 *
 * O conteúdo fechado fica no DOM mas `inert` (fora da ordem de Tab e da
 * árvore de acessibilidade), então os campos dentro dele mantêm o estado
 * (ex.: um input preenchido) mesmo com o item recolhido.
 *
 * @example
 * <EAccordionItem value="squat" title="Agachamento" description="Planejado: 4 × 8">
 *   <template #prepend><ECheckbox v-model="done" aria-label="Agachamento feito" /></template>
 *   <EInputNumber v-model="reps" label="Reps" />
 * </EAccordionItem>
 */
const props = defineProps({
  /** Identificador do item — é o que o `v-model` do `EAccordion` guarda. Único dentro do accordion. */
  value: {
    type: [String, Number],
    required: true,
  },

  /** Título exibido no cabeçalho (ignorado se o slot `#title` for usado). */
  title: {
    type: String,
    default: '',
  },

  /** Texto secundário, ao lado do título, em tom mais discreto (ignorado se o slot `#description` for usado). */
  description: {
    type: String,
    default: '',
  },

  /** Desabilita o cabeçalho: o item não abre nem fecha. */
  disabled: {
    type: Boolean,
    default: false,
  },
});

const accordion = inject('eAccordion', null);

if (!accordion) {
  throw new Error('EAccordionItem precisa estar dentro de um <EAccordion>.');
}

const uid = useId();
const triggerId = `e-accordion-trigger-${uid}`;
const contentId = `e-accordion-content-${uid}`;

const open = computed(() => accordion.isOpen(props.value));

function onToggle() {
  if (!props.disabled) accordion.toggle(props.value);
}
</script>

<template>
  <div class="e-accordion-item" :class="{ 'e-accordion-item--open': open, 'e-accordion-item--disabled': disabled }">
    <div class="e-accordion-item__header">
      <div v-if="$slots.prepend" class="e-accordion-item__prepend">
        <slot name="prepend" />
      </div>

      <h3 class="e-accordion-item__heading">
        <button
          :id="triggerId"
          type="button"
          class="e-accordion-item__trigger"
          data-e-accordion-trigger
          :disabled="disabled"
          :aria-expanded="open"
          :aria-controls="contentId"
          @click="onToggle"
        >
          <span class="e-accordion-item__title">
            <slot name="title">{{ title }}</slot>
          </span>
          <span v-if="description || $slots.description" class="e-accordion-item__description">
            <slot name="description">{{ description }}</slot>
          </span>
          <EIcon icon="expand_more" size="small" class="e-accordion-item__chevron" aria-hidden="true" />
        </button>
      </h3>

      <div v-if="$slots.append" class="e-accordion-item__append">
        <slot name="append" />
      </div>
    </div>

    <div
      :id="contentId"
      class="e-accordion-item__panel"
      role="region"
      :aria-labelledby="triggerId"
      v-bind="open ? {} : { inert: '' }"
    >
      <div class="e-accordion-item__panel-inner">
        <div class="e-accordion-item__content">
          <slot />
        </div>
      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.e-accordion-item {
  border-bottom: 1px solid var(--e-color-border);

  &:last-child {
    border-bottom: none;
  }
}

.e-accordion-item__header {
  display: flex;
  align-items: center;
  gap: var(--e-space-3);
}

.e-accordion-item__prepend,
.e-accordion-item__append {
  display: flex;
  align-items: center;
  flex: 0 0 auto;
}

.e-accordion-item__heading {
  flex: 1 1 auto;
  min-width: 0;
  margin: 0;
  font: inherit;
}

.e-accordion-item__trigger {
  display: flex;
  align-items: center;
  gap: var(--e-space-3);
  width: 100%;
  padding: var(--e-space-4) 0;
  border: none;
  background: transparent;
  color: var(--e-color-text);
  font: inherit;
  font-weight: var(--e-font-weight-medium);
  text-align: left;
  cursor: pointer;

  &:hover:not(:disabled) .e-accordion-item__title {
    text-decoration: underline;
  }

  &:focus-visible {
    outline: 2px solid var(--e-color-primary-border);
    outline-offset: 2px;
    border-radius: var(--e-radius-sm);
  }

  &:disabled {
    color: var(--e-color-text-disabled);
    cursor: not-allowed;
  }
}

.e-accordion-item__title {
  flex: 0 1 auto;
  min-width: 0;
}

.e-accordion-item__description {
  flex: 1 1 auto;
  min-width: 0;
  font-size: var(--e-font-size-sm);
  font-weight: var(--e-font-weight-regular);
  color: var(--e-color-text-secondary);
}

.e-accordion-item__chevron {
  flex: 0 0 auto;
  margin-left: auto;
  color: var(--e-color-text-secondary);
  transition: transform var(--e-transition-base);
}

.e-accordion-item--open .e-accordion-item__chevron {
  transform: rotate(180deg);
}

// Altura animada sem medir nada em JS: a linha do grid vai de 0fr a 1fr.
.e-accordion-item__panel {
  display: grid;
  grid-template-rows: 0fr;
  transition: grid-template-rows var(--e-transition-base);
}

.e-accordion-item--open .e-accordion-item__panel {
  grid-template-rows: 1fr;
}

.e-accordion-item__panel-inner {
  min-height: 0;
  overflow: hidden;
}

// Folga nas laterais/topo pra o anel de foco dos campos do conteúdo não ser cortado pelo overflow do painel.
.e-accordion-item__content {
  padding: var(--e-space-1) var(--e-space-1) var(--e-space-4);
}

@media (prefers-reduced-motion: reduce) {
  .e-accordion-item__chevron,
  .e-accordion-item__panel {
    transition: none;
  }
}
</style>
