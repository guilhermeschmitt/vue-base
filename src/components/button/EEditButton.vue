<script setup>
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import EButton from './EButton.vue';

/**
 * EEditButton — botão de ação "editar" para linhas de tabela (ver
 * `ETable.vue`). Por padrão navega para a rota irmã com sufixo `.edit` no
 * lugar do `.list` da rota atual (mesma convenção de nomes gerada por
 * `createCrudRoute.js`); passe `to` pra navegar pra outro lugar.
 *
 * `permission` precisa vir já resolvida como booleano por quem usa o
 * componente (mesmo padrão do `createPermission` do `EHeader`).
 *
 * @example
 * <EEditButton :params="{ id: item.id }" :permission="hasPermission" />
 */
const props = defineProps({
  /** Nome da rota de destino. Se não for passado, deriva da rota atual (troca o sufixo ".list" por ".edit"). */
  to: {
    type: String,
    default: undefined,
  },

  /** Parâmetros de rota usados na navegação (ex.: `{ id: item.id }`). */
  params: {
    type: Object,
    default: () => ({}),
  },

  /** Permissão (já resolvida) para usar o botão — quando `false`, fica desabilitado. */
  permission: {
    type: Boolean,
    default: true,
  },

  /** Desabilita o botão por qualquer outro motivo (ex.: regra de negócio da linha). */
  disabled: {
    type: Boolean,
    default: false,
  },

  /** Texto exibido (via `title` nativo) quando o botão está desabilitado. */
  disabledReason: {
    type: String,
    default: '',
  },
});

const route = useRoute();
const router = useRouter();

const targetRoute = computed(() => props.to || route.name.replace(/\.list$/, '.edit'));
const isDisabled = computed(() => props.disabled || !props.permission);

function handleClick() {
  router.push({ name: targetRoute.value, params: props.params });
}
</script>

<template>
  <EButton
    icon="edit"
    label="Editar"
    ghost
    rounded
    :disabled="isDisabled"
    :title="isDisabled ? disabledReason : undefined"
    @click="handleClick"
  />
</template>
