<script setup>
/**
 * ESubHeader — título de seção, usado dentro de um ECard (ex.: título do
 * corpo do EForm, ou o "Resultados" no topo do `ETable`).
 *
 * O slot `#actions`, à direita do título, é opcional — sem ele, o
 * componente renderiza só o `<h2>`, exatamente como antes.
 *
 * @example
 * <ESubHeader title="Dados do usuário" />
 *
 * @example Com ações à direita
 * <ESubHeader title="Resultados">
 *   <template #actions>
 *     <EButton icon="download" ghost />
 *   </template>
 * </ESubHeader>
 */
defineProps({
  /** Texto do título. Se vazio (e sem o slot `#actions`), o componente não renderiza nada. */
  title: {
    type: String,
    default: '',
  },
});
</script>

<template>
  <div v-if="title || $slots.actions" class="e-sub-header">
    <h2 v-if="title" class="e-sub-header__title">{{ title }}</h2>

    <div v-if="$slots.actions" class="e-sub-header__actions">
      <slot name="actions" />
    </div>
  </div>
</template>

<style lang="scss" scoped>
.e-sub-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--e-space-4);
  flex-wrap: wrap;
}

.e-sub-header__title {
  margin: 0;
  font-family: var(--e-font-family-heading);
  font-size: var(--e-font-size-xl);
  font-weight: var(--e-font-weight-semibold);
  color: var(--e-color-text);
}

.e-sub-header__actions {
  display: flex;
  align-items: center;
  gap: var(--e-space-3);
}
</style>
