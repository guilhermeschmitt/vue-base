<script setup>
/**
 * ESubHeader — título de seção, usado dentro de um ECard (ex.: título do
 * corpo do EForm).
 *
 * @example
 * <ESubHeader title="Dados do usuário" />
 */
defineProps({
  /** Texto do título. Se vazio, o componente não renderiza nada. */
  title: {
    type: String,
    default: '',
  },
});
</script>

<template>
  <h2 v-if="title" class="e-sub-header">{{ title }}</h2>
</template>

<style lang="scss" scoped>
.e-sub-header {
  margin: 0;
  font-family: var(--e-font-family-heading);
  font-size: var(--e-font-size-xl);
  font-weight: var(--e-font-weight-semibold);
  color: var(--e-color-text);
}
</style>
