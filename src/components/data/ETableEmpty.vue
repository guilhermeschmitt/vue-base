<script setup>
import EEmptyState from '../panel/EEmptyState.vue';

/**
 * ETableEmpty — estado vazio do `ETable`, desenhado pelo `EEmptyState` (mesmo visual dos outros vazios da lib). Duas
 * situações: antes da primeira busca de uma tabela com `filterBeforeLoad` (`showEmptyFilterText`: ícone `search` e
 * `emptyFilterText`) e a busca sem registros — ícone `icon`, `title` e a descrição (`description`, ou o antigo
 * `emptyCollectionText` quando não há título nem descrição). O slot padrão vira a ação do vazio (ex.: um botão).
 *
 * @example
 * <ETableEmpty icon="report" title="No errors reported" description="Errors reported on this task show up here." />
 */
const props = defineProps({
  /** Mostra `emptyFilterText` no lugar do vazio da busca. */
  showEmptyFilterText: {
    type: Boolean,
    default: false,
  },
  /** Mensagem exibida antes do usuário realizar a primeira busca (`filterBeforeLoad`). */
  emptyFilterText: {
    type: String,
    default: 'Use the filters above to search.',
  },
  /** Mensagem de uma linha só, quando não há `title` nem `description` (forma antiga, ainda aceita). */
  emptyCollectionText: {
    type: String,
    default: 'No records found.',
  },
  /** Ícone (Material Symbols) do vazio da busca. */
  icon: {
    type: String,
    default: 'inbox',
  },
  /** Título do vazio da busca. */
  title: {
    type: String,
    default: '',
  },
  /** Texto de apoio do vazio da busca. */
  description: {
    type: String,
    default: '',
  },
});
</script>

<template>
  <EEmptyState v-if="props.showEmptyFilterText" icon="search" :description="props.emptyFilterText" />
  <EEmptyState
    v-else
    :icon="props.icon"
    :title="props.title"
    :description="props.title || props.description ? props.description : props.emptyCollectionText"
  >
    <template v-if="$slots.default" #default>
      <slot />
    </template>
  </EEmptyState>
</template>
