<script setup>
/**
 * ERow — container de um grid responsivo de 16 colunas, para uso em
 * formulários e em layouts de página em geral. Cada filho direto deve ser um
 * `ECol` (ver `ECol.vue`); o span de cada `ECol` é relativo a essas 16
 * colunas do `ERow`.
 *
 * De propósito, `ERow` e `ECol` são componentes separados (em vez do span
 * "morar" dentro do `EInputWrapper`, por exemplo) — cada campo/bloco de
 * conteúdo decide se participa de um grid ou não, o grid não é uma
 * característica embutida do que está dentro dele.
 *
 * @example
 * <ERow gap="4">
 *   <ECol :cols="8"><EInputText v-model="form.nome" label="Nome" /></ECol>
 *   <ECol :cols="8"><EInputText v-model="form.email" label="Email" /></ECol>
 *   <ECol :cols="{ base: 16, md: 8 }"><EInputText v-model="form.cidade" label="Cidade" /></ECol>
 * </ERow>
 */
defineProps({
  /**
   * Espaçamento entre as colunas (linha e coluna), como um step da escala
   * de espaçamento da lib (`--e-space-N` — ver `tokens.scss`).
   */
  gap: {
    type: [Number, String],
    default: 4,
  },
});
</script>

<template>
  <div class="e-row" :style="{ '--e-row-gap': `var(--e-space-${gap})` }">
    <slot />
  </div>
</template>

<style lang="scss" scoped>
.e-row {
  display: grid;
  // `minmax(0, 1fr)` em vez de só `1fr`: sem o `minmax`, o mínimo implícito de
  // uma coluna de grid é "content" (auto), então um filho com conteúdo largo
  // e não-quebrável (ex.: um input) empurra a coluna além do span pedido.
  grid-template-columns: repeat(16, minmax(0, 1fr));
  gap: var(--e-row-gap);
}
</style>
