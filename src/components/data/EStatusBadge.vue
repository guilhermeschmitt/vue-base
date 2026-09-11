<script setup>
import { computed } from 'vue';

/**
 * EStatusBadge — badge para um valor que pode assumir várias opções (ao
 * contrário do `EStatus`, que só lida com booleano). O que aparece é
 * decidido comparando `value` com o `value` de cada item de `options`
 * (`{ label, value, color }`) — o item encontrado empresta seu `label` e
 * `color` pro badge. Se nenhum item bater, mostra um badge neutro com o
 * próprio `value` cru dentro (em vez de esconder um dado inesperado).
 *
 * `color` é uma cor CSS livre (ex.: `"#f59e0b"` ou, preferencialmente, um
 * token `var(--e-color-*)` da lib) — o fundo "subtle" do badge é derivado
 * dela em tempo real via `color-mix()`, então não precisa de um par
 * cor+fundo pronto por opção (mesma ideia do `color` do `ELegenda`, só que
 * aplicado ao badge inteiro, não só a um ponto).
 *
 * @example
 * <EStatusBadge
 *   :value="pedido.situacao"
 *   :options="[
 *     { label: 'Pendente', value: 'PENDING', color: 'var(--e-color-warning)' },
 *     { label: 'Aprovado', value: 'APPROVED', color: 'var(--e-color-success)' },
 *     { label: 'Rejeitado', value: 'REJECTED', color: 'var(--e-color-danger)' },
 *   ]"
 * />
 */
const props = defineProps({
  /** Valor atual — comparado com o `value` de cada item de `options`. */
  value: {
    type: [String, Number, Boolean],
    default: null,
  },

  /** Opções possíveis: `{ label: string, value: string|number|boolean, color: string }`. */
  options: {
    type: Array,
    default: () => [],
  },
});

const matchedOption = computed(() => props.options.find((option) => option.value === props.value));

const label = computed(() => matchedOption.value?.label ?? String(props.value ?? ''));

const badgeStyle = computed(() => {
  const color = matchedOption.value?.color;

  if (!color) return {};

  return {
    color,
    background: `color-mix(in srgb, ${color} 16%, transparent)`,
  };
});
</script>

<template>
  <span class="e-status-badge" :class="{ 'e-status-badge--unknown': !matchedOption }" :style="badgeStyle">
    <span class="e-status-badge__dot" />
    {{ label }}
  </span>
</template>

<style lang="scss" scoped>
.e-status-badge {
  display: inline-flex;
  align-items: center;
  gap: var(--e-space-2);
  padding: var(--e-space-1) var(--e-space-3);
  font-size: var(--e-font-size-sm);
  font-weight: var(--e-font-weight-medium);
  border-radius: var(--e-radius-full);

  &--unknown {
    color: var(--e-color-text-secondary);
    background: var(--e-color-surface-hover);
  }
}

.e-status-badge__dot {
  width: 6px;
  height: 6px;
  border-radius: var(--e-radius-full);
  background: currentColor;
}
</style>
