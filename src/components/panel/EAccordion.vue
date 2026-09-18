<script setup>
import { provide, ref } from 'vue';

/**
 * EAccordion — lista de seções que expandem/recolhem (inspirado no
 * Accordion do shadcn/ui, https://ui.shadcn.com/docs/components/base/accordion).
 * Cada seção é um `EAccordionItem` (o cabeçalho clicável + o conteúdo); o
 * `EAccordion` só guarda quais estão abertas e cuida da navegação por
 * teclado entre os cabeçalhos.
 *
 * `v-model` guarda o `value` do(s) item(ns) aberto(s):
 * - `type="single"` (padrão): um valor (ou `null`, tudo fechado). Abrir um
 *   item fecha o que estava aberto. Com `collapsible` (padrão), clicar no
 *   item aberto o fecha; sem ele, sempre sobra um aberto.
 * - `type="multiple"`: um array de valores — cada item abre/fecha
 *   independente dos outros.
 *
 * Sem `v-model`, o estado é interno (começa fechado).
 *
 * Teclado: Tab/Shift+Tab e Enter/Espaço (nativos do `<button>`) mais
 * Setas ↑/↓, Home e End movendo o foco entre os cabeçalhos.
 *
 * @example Um item aberto por vez
 * <EAccordion v-model="open">
 *   <EAccordionItem value="a" title="Envio">Prazo de 3 dias úteis.</EAccordionItem>
 *   <EAccordionItem value="b" title="Troca">Até 30 dias.</EAccordionItem>
 * </EAccordion>
 *
 * @example Vários abertos, com controle na frente do título
 * <EAccordion v-model="open" type="multiple">
 *   <EAccordionItem value="a" title="Agachamento" description="4 × 8">
 *     <template #prepend><ECheckbox v-model="done" aria-label="Agachamento feito" /></template>
 *     ...inputs
 *   </EAccordionItem>
 * </EAccordion>
 */
const props = defineProps({
  /**
   * `single`: no máximo um item aberto. `multiple`: vários ao mesmo tempo.
   * @values 'single' | 'multiple'
   */
  type: {
    type: String,
    default: 'single',
    validator: (value) => ['single', 'multiple'].includes(value),
  },

  /** Só em `type="single"`: permite fechar o item aberto clicando nele de novo. */
  collapsible: {
    type: Boolean,
    default: true,
  },
});

/** `value` do item aberto (`single`) ou array de `value`s abertos (`multiple`). */
const model = defineModel({
  type: [String, Number, Array],
  default: undefined,
});

const rootRef = ref(null);

function isOpen(value) {
  if (props.type === 'multiple') return Array.isArray(model.value) && model.value.includes(value);
  return model.value === value;
}

function toggle(value) {
  if (props.type === 'multiple') {
    const current = Array.isArray(model.value) ? model.value : [];
    model.value = current.includes(value) ? current.filter((item) => item !== value) : [...current, value];
    return;
  }

  if (model.value === value) {
    if (props.collapsible) model.value = null;
    return;
  }

  model.value = value;
}

provide('eAccordion', { isOpen, toggle });

function onKeydown(event) {
  const keys = ['ArrowDown', 'ArrowUp', 'Home', 'End'];
  if (!keys.includes(event.key)) return;

  const triggers = [...rootRef.value.querySelectorAll('[data-e-accordion-trigger]:not(:disabled)')];
  const current = triggers.indexOf(document.activeElement);
  if (current === -1) return;

  event.preventDefault();

  const target = {
    ArrowDown: (current + 1) % triggers.length,
    ArrowUp: (current - 1 + triggers.length) % triggers.length,
    Home: 0,
    End: triggers.length - 1,
  }[event.key];

  triggers[target].focus();
}
</script>

<template>
  <div ref="rootRef" class="e-accordion" @keydown="onKeydown">
    <slot />
  </div>
</template>

<style lang="scss" scoped>
.e-accordion {
  display: flex;
  flex-direction: column;
}
</style>
