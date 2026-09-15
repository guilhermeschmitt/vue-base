<script setup>
import EButton from "../button/EButton.vue";
import EIcon from "../icon/EIcon.vue";
import EDivider from "../panel/EDivider.vue";

/**
 * EFilter — moldura visual da barra de filtros do `ETable`: uma faixa
 * escura com um ícone de busca à esquerda (clicável, recolhe/expande os
 * campos), os campos de filtro no meio (via slot padrão — normalmente o
 * template de um componente próprio da view, ex.: `<EInputText />`/`<ESelect />`
 * dentro de um `ERow`/`ECol`) e os botões de buscar/limpar à direita.
 *
 * Não sabe nada sobre o que está dentro do slot — quem monta a view lê os
 * valores do filtro (geralmente via um componente de filtro próprio, com
 * `defineExpose({ form })`) e decide o que fazer nos eventos `search`/`clear`.
 *
 * @example
 * <EFilter @search="onSearch" @clear="onClear">
 *   <ERow gap="4">
 *     <ECol :cols="8"><EInputText v-model="filter.nome" label="Nome" /></ECol>
 *   </ERow>
 * </EFilter>
 */

defineProps({
  /** Texto do botão de buscar. */
  searchButtonCaption: {
    type: String,
    default: "Buscar",
  },

  /** Texto do botão de limpar. */
  clearButtonCaption: {
    type: String,
    default: "Limpar",
  },

  /** Enquanto `true`, desabilita os botões de buscar/limpar (ex.: tabela já carregando). */
  loading: {
    type: Boolean,
    default: false,
  },
});

/** Emitido ao clicar em "Buscar" ou "Limpar", respectivamente. */
defineEmits(["search", "clear"]);
</script>

<template>
  <div class="e-filter">
    <div class="e-filter__border">
      <EIcon icon="search" />
    </div>

    <div class="e-filter__body">
      <div class="e-filter__fields">
        <slot />
      </div>

      <EDivider style="height: 100%; border-right: solid 1px var(--e-color-border);"/>

      <div class="e-filter__actions">
        <EButton
          :label="searchButtonCaption"
          :disabled="loading"
          @click="$emit('search')"
        />
        <EButton
          type="secondary"
          outlined
          :label="clearButtonCaption"
          :disabled="loading"
          @click="$emit('clear')"
        />
      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.e-filter {
  display: flex;
  align-items: stretch;
  background: var(--e-color-surface);
  border: 1px solid var(--e-color-border);
  border-radius: var(--e-radius-lg);
}

.e-filter__border {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 64px;
  border: none;
  border-radius: var(--e-radius-lg) 0 0 var(--e-radius-lg);
  background: var(--e-color-primary);
  color: var(--e-color-primary-contrast);
}

.e-filter__body {
  flex: 1 1 auto;
  display: flex;
  align-items: center;
  gap: var(--e-space-6);
  min-width: 0;
  padding: var(--e-space-4) var(--e-space-6);
}

.e-filter__fields {
  flex: 1 1 auto;
  min-width: 0;
}

.e-filter__actions {
  flex: 0 0 auto;
  display: flex;
  flex-direction: column;
  gap: var(--e-space-2);
}
</style>
