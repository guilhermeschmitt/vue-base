<script setup>
import { computed } from 'vue';

/**
 * EStatus — badge para um valor booleano (ex.: coluna "ativo" de uma
 * tabela). Usado automaticamente pelo `ETable` para colunas com
 * `type: 'boolean'` (ver `ETable.vue`), mas pode ser usado avulso.
 *
 * @example
 * <EStatus :value="usuario.ativo" />
 * <EStatus :value="pedido.pago" true-label="Pago" false-label="Pendente" />
 */
const props = defineProps({
  /** Valor booleano exibido. */
  value: {
    type: Boolean,
    default: false,
  },

  /** Texto exibido quando `value` é `true`. */
  trueLabel: {
    type: String,
    default: 'Ativo',
  },

  /** Texto exibido quando `value` é `false`. */
  falseLabel: {
    type: String,
    default: 'Inativo',
  },
});

const label = computed(() => (props.value ? props.trueLabel : props.falseLabel));
</script>

<template>
  <span class="e-status" :class="value ? 'e-status--true' : 'e-status--false'">
    <span class="e-status__dot" />
    {{ label }}
  </span>
</template>

<style lang="scss" scoped>
.e-status {
  display: inline-flex;
  align-items: center;
  gap: var(--e-space-2);
  padding: var(--e-space-1) var(--e-space-3);
  font-size: var(--e-font-size-sm);
  font-weight: var(--e-font-weight-medium);
  border-radius: var(--e-radius-full);

  &--true {
    color: var(--e-color-success);
    background: var(--e-color-success-subtle);
  }

  &--false {
    color: var(--e-color-danger);
    background: var(--e-color-danger-subtle);
  }
}

.e-status__dot {
  width: 6px;
  height: 6px;
  border-radius: var(--e-radius-full);
  background: currentColor;
}
</style>
