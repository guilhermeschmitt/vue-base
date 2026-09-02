<script setup>

</script>

<template>
  <button>
    TESTE 456567
  </button>
</template>

<!-- 
doc string
/compact compactar a conversa
/clear perde todo o contexto da conversa
-->

<style lang="scss" scoped>
button {
  font-family: var(--e-font-family-base);
  font-size: var(--e-font-size-md);
  font-weight: var(--e-font-weight-medium);
  line-height: var(--e-line-height-normal);
  color: var(--e-color-primary-contrast);
  background: var(--e-color-primary);
  border: 1px solid transparent;
  border-radius: var(--e-radius-md);
  padding: var(--e-space-2) var(--e-space-4);
  cursor: pointer;
  transition:
    background var(--e-transition-fast),
    box-shadow var(--e-transition-fast);

  &:hover {
    background: var(--e-color-primary-hover);
  }

  &:active {
    background: var(--e-color-primary-active);
  }

  &:focus-visible {
    outline: 2px solid var(--e-color-primary-border);
    outline-offset: 2px;
  }

  &:disabled {
    background: var(--e-color-border);
    color: var(--e-color-text-disabled);
    cursor: not-allowed;
  }
}
</style>
