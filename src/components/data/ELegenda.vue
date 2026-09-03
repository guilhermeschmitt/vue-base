<script setup>
/**
 * ELegenda — legenda compacta em formato de pílula, para explicar o
 * significado de uma cor/destaque usado nas linhas do `ETable` (ex.:
 * "Nunca participou do comitê" ao lado de uma linha destacada).
 *
 * `legenda` é um array de `{ label, color? }` — cada item vira um texto,
 * com um ponto colorido antes se `color` for passado. Vários itens são
 * separados por vírgula.
 *
 * @example
 * <ELegenda :legenda="[{ label: 'Nunca participou do comitê' }]" />
 * <ELegenda :legenda="[{ label: 'Pendente', color: 'var(--e-color-warning)' }, { label: 'Atrasado', color: 'var(--e-color-danger)' }]" />
 */
defineProps({
  /** Itens da legenda: `{ label: string, color?: string }`. */
  legenda: {
    type: Array,
    default: () => [],
  },
});
</script>

<template>
  <div v-if="legenda.length > 0" class="e-legenda">
    <span class="e-legenda__tag">Legenda</span>

    <span class="e-legenda__items">
      <span v-for="(item, index) in legenda" :key="item.label" class="e-legenda__item">
        <span v-if="item.color" class="e-legenda__dot" :style="{ background: item.color }" />
        {{ item.label }}<template v-if="index < legenda.length - 1">,</template>
      </span>
    </span>
  </div>
</template>

<style lang="scss" scoped>
.e-legenda {
  display: inline-flex;
  align-items: center;
  gap: var(--e-space-3);
  padding: var(--e-space-2) var(--e-space-4);
  font-size: var(--e-font-size-sm);
  border: 1px solid var(--e-color-border);
  border-radius: var(--e-radius-full);
}

.e-legenda__tag {
  font-weight: var(--e-font-weight-semibold);
  color: var(--e-color-text-secondary);
  text-transform: uppercase;
  letter-spacing: 0.04em;
  padding-right: var(--e-space-3);
  border-right: 1px solid var(--e-color-border);
}

.e-legenda__items {
  display: inline-flex;
  flex-wrap: wrap;
  gap: var(--e-space-1);
  color: var(--e-color-text);
}

.e-legenda__item {
  display: inline-flex;
  align-items: center;
  gap: var(--e-space-1);
}

.e-legenda__dot {
  width: 8px;
  height: 8px;
  border-radius: var(--e-radius-full);
}
</style>
