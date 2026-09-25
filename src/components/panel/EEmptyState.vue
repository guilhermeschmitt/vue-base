<script setup>
import EIcon from '../icon/EIcon.vue';

/**
 * EEmptyState — bloco "não há nada aqui" pra listas/painéis vazios fora de
 * uma tabela (a `ETable` já tem o próprio estado vazio). Ícone, título e
 * descrição opcionais centralizados; o slot padrão recebe uma ação (ex.: um
 * `EButton`). Vale também pra "vazio bom" — uma lista de alertas sem
 * nenhum alerta —, escolhendo `icon`/`title` de acordo.
 *
 * @example
 * <EEmptyState title="Nenhum aluno em risco" description="Todos treinaram nos últimos 7 dias." />
 *
 * @example Com ação
 * <EEmptyState icon="fitness_center" title="Sem treinos">
 *   <EButton label="Novo treino" />
 * </EEmptyState>
 */
defineProps({
  /** Nome do ícone (Material Symbols) exibido no topo. Vazio esconde o ícone. */
  icon: {
    type: String,
    default: 'inbox',
  },

  /** Título curto — a frase principal do estado vazio. */
  title: {
    type: String,
    default: '',
  },

  /** Texto de apoio abaixo do título. */
  description: {
    type: String,
    default: '',
  },
});
</script>

<template>
  <div class="e-empty-state">
    <EIcon v-if="icon" :icon="icon" size="large" class="e-empty-state__icon" aria-hidden="true" />
    <p v-if="title" class="e-empty-state__title">{{ title }}</p>
    <p v-if="description" class="e-empty-state__description">{{ description }}</p>
    <div v-if="$slots.default" class="e-empty-state__action">
      <slot />
    </div>
  </div>
</template>

<style lang="scss" scoped>
.e-empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--e-space-2);
  padding: var(--e-space-8) var(--e-space-4);
  text-align: center;
}

.e-empty-state__icon {
  color: var(--e-color-text-disabled);
}

.e-empty-state__title {
  margin: 0;
  font-size: var(--e-font-size-md);
  font-weight: var(--e-font-weight-medium);
  color: var(--e-color-text);
}

.e-empty-state__description {
  margin: 0;
  max-width: 36ch;
  font-size: var(--e-font-size-sm);
  color: var(--e-color-text-secondary);
}

.e-empty-state__action {
  margin-top: var(--e-space-2);
}
</style>
