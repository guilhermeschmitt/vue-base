<script setup>
import ESkeleton from '../panel/ESkeleton.vue';

/**
 * EDescriptionList — pares rótulo/valor de um registro (tela de resumo/detalhe), num `<dl>` semântico em
 * grade: as colunas se ajustam à largura (`min-column-width`), então vira uma coluna só no celular sem
 * precisar de breakpoint. Valor vazio (`null`/`undefined`/`''`) mostra `empty` (um traço), nunca some —
 * a posição dos campos não pula de um registro pro outro.
 *
 * Cada item é `{ key, label, value?, full? }`: `full` ocupa a linha inteira (textos longos, ex.: descrição).
 * Pra um valor que não é texto simples (badge, link, botão), use o slot com o nome do `key` —
 * `#<key>="{ item }"`; ele substitui só o valor, o rótulo continua vindo do item. Enquanto `loading`,
 * cada valor vira um skeleton (os rótulos continuam, então a forma da tela já aparece).
 *
 * @example
 * <EDescriptionList
 *   :items="[
 *     { key: 'requester', label: 'Requested by', value: 'Ana Souza' },
 *     { key: 'status', label: 'Status' },
 *     { key: 'description', label: 'Description', value: service.description, full: true },
 *   ]"
 * >
 *   <template #status><EStatusBadge :value="service.status" :options="STATUS_OPTIONS" /></template>
 * </EDescriptionList>
 */
defineProps({
  /** Campos: `{ key: string, label: string, value?: string|number, full?: boolean }`. */
  items: {
    type: Array,
    default: () => [],
  },

  /** Largura mínima de cada coluna (qualquer medida CSS): define quantas colunas cabem na linha. */
  minColumnWidth: {
    type: String,
    default: '12rem',
  },

  /** Texto no lugar de um valor vazio. */
  empty: {
    type: String,
    default: '—',
  },

  /** Enquanto `true`, troca os valores por skeletons. */
  loading: {
    type: Boolean,
    default: false,
  },
});

const isEmpty = (value) => value === null || value === undefined || value === '';
</script>

<template>
  <dl class="e-description-list" :style="{ '--e-description-list-min': minColumnWidth }" :aria-busy="loading">
    <div
      v-for="item in items"
      :key="item.key"
      class="e-description-list__item"
      :class="{ 'e-description-list__item--full': item.full }"
    >
      <dt class="e-description-list__label">{{ item.label }}</dt>
      <dd class="e-description-list__value">
        <ESkeleton v-if="loading" height="1rem" :width="item.full ? '80%' : '60%'" />
        <slot v-else-if="$slots[item.key]" :name="item.key" :item="item" />
        <span v-else-if="isEmpty(item.value)" class="e-description-list__empty">{{ empty }}</span>
        <template v-else>{{ item.value }}</template>
      </dd>
    </div>
  </dl>
</template>

<style lang="scss" scoped>
.e-description-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, var(--e-description-list-min)), 1fr));
  gap: var(--e-space-5) var(--e-space-6);
  margin: 0;
}

.e-description-list__item {
  display: flex;
  flex-direction: column;
  gap: var(--e-space-1);
  min-width: 0;

  &--full {
    grid-column: 1 / -1;
  }
}

.e-description-list__label {
  font-size: var(--e-font-size-sm);
  font-weight: var(--e-font-weight-medium);
  color: var(--e-color-text-secondary);
}

.e-description-list__value {
  margin: 0;
  font-size: var(--e-font-size-md);
  color: var(--e-color-text);
  overflow-wrap: anywhere;
  white-space: pre-line;
}

.e-description-list__empty {
  color: var(--e-color-text-secondary);
}
</style>
