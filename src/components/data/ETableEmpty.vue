<script setup>
import EIcon from '../icon/EIcon.vue';

/**
 * ETableEmpty — estado vazio do `ETable`. Tem duas mensagens possíveis:
 * `emptyFilterText` (quando a tabela usa `filterBeforeLoad` e o usuário
 * ainda não buscou nada — ver `showEmptyFilterText`) e
 * `emptyCollectionText` (quando a busca rodou e não retornou registros).
 *
 * @example
 * <ETableEmpty empty-collection-text="Nenhum cliente encontrado." />
 */
defineProps({
  /** Mostra `emptyFilterText` no lugar de `emptyCollectionText`. */
  showEmptyFilterText: {
    type: Boolean,
    default: false,
  },

  /** Mensagem exibida antes do usuário realizar a primeira busca (`filterBeforeLoad`). */
  emptyFilterText: {
    type: String,
    default: 'Para exibir os registros, realize a busca utilizando os filtros acima.',
  },

  /** Mensagem exibida quando a busca não retornou nenhum registro. */
  emptyCollectionText: {
    type: String,
    default: 'Nenhum registro encontrado.',
  },
});
</script>

<template>
  <div class="e-table-empty">
    <EIcon :icon="showEmptyFilterText ? 'search' : 'inbox'" size="large" class="e-table-empty__icon" />
    <p class="e-table-empty__text">{{ showEmptyFilterText ? emptyFilterText : emptyCollectionText }}</p>
  </div>
</template>

<style lang="scss" scoped>
.e-table-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--e-space-3);
  padding: var(--e-space-10) var(--e-space-6);
  text-align: center;
  color: var(--e-color-text-secondary);
}

.e-table-empty__icon {
  color: var(--e-color-text-disabled);
}

.e-table-empty__text {
  margin: 0;
  font-size: var(--e-font-size-sm);
  max-width: 360px;
}
</style>
