<script setup>
import ESkeleton from "./ESkeleton.vue";
import EDivider from "../panel/EDivider.vue";

/**
 * ECard — container com borda/sombra, usado como moldura de conteúdo (ex.:
 * corpo do EForm). Enquanto `loading` é `true`, o conteúdo (slot padrão e
 * slot `footer`) fica escondido e um placeholder em skeleton aparece no
 * lugar — então qualquer botão/campo dentro do card também some enquanto
 * carrega, sem precisar desabilitar cada um manualmente. O skeleton padrão
 * é um formato genérico (título + linhas de texto, e dois botões no rodapé
 * se `footer` estiver preenchido); passe o slot `#skeleton` pra desenhar um
 * formato específico pro seu conteúdo (ex.: imitando a tabela/formulário
 * real que vai aparecer). Com `keepMounted`, o conteúdo continua montado
 * (só oculto) durante o `loading` em vez de ser desmontado — ver a prop.
 *
 * @example
 * <ECard :loading="loading">
 *   Conteúdo do card
 *   <template #footer>Rodapé</template>
 * </ECard>
 *
 * @example Skeleton customizado
 * <ECard :loading="loading">
 *   <template #skeleton>
 *     <ESkeleton circle width="48px" height="48px" />
 *     <ESkeleton height="1rem" width="60%" />
 *   </template>
 *   Conteúdo do card
 * </ECard>
 */
defineProps({
  /** Enquanto `true`, esconde o conteúdo (slot padrão + `footer`) e mostra um placeholder em skeleton no lugar. */
  loading: {
    type: Boolean,
    default: false,
  },

  /** Remove o fundo/borda/sombra do card, deixando só o conteúdo. */
  transparent: {
    type: Boolean,
    default: false,
  },

  /** Corpo sem padding — pro conteúdo encostar nas bordas (ex.: uma tabela dentro de outro card, com `transparent`). */
  flush: {
    type: Boolean,
    default: false,
  },

  /** Esconde o `EDivider` que separa o corpo do rodapé (slot `footer`). */
  hideFooterDivider: {
    type: Boolean,
    default: false,
  },

  /**
   * Durante `loading`, mantém o conteúdo montado (só oculto, via `v-show`) em
   * vez de desmontá-lo — o skeleton aparece do mesmo jeito. Necessário quando
   * o conteúdo é um componente com estado próprio que não pode ser destruído
   * no meio de uma operação (ex.: um passo do `EStepper` que é ele mesmo quem
   * salva e liga o `loading` — desmontar perderia o que foi digitado e
   * dispararia o carregamento dele de novo).
   */
  keepMounted: {
    type: Boolean,
    default: false,
  },
});
</script>

<template>
  <div class="e-card" :class="{ 'e-card--transparent': transparent, 'e-card--flush': flush }">
    <template v-if="loading">
      <div class="e-card__body">
        <slot name="skeleton">
          <ESkeleton height="1.25rem" width="35%" />
          <ESkeleton height="0.875rem" width="92%" />
          <ESkeleton height="0.875rem" width="78%" />
          <ESkeleton height="0.875rem" width="85%" />
        </slot>
      </div>

      <div v-if="$slots.footer" class="e-card__footer e-card__footer--skeleton">
        <ESkeleton height="2.5rem" width="96px" radius="var(--e-radius-md)" />
        <ESkeleton height="2.5rem" width="96px" radius="var(--e-radius-md)" />
      </div>
    </template>

    <template v-if="!loading || keepMounted">
      <div v-show="!loading" class="e-card__body">
        <slot />
      </div>

      <div v-if="$slots.footer" v-show="!loading" class="e-card__footer">
        <EDivider v-if="!hideFooterDivider" />
        <slot name="footer" />
      </div>
    </template>
  </div>
</template>

<style lang="scss" scoped>
.e-card {
  display: flex;
  flex-direction: column;
  background: var(--e-color-surface);
  border: 1px solid var(--e-color-border);
  border-radius: var(--e-radius-lg);
  box-shadow: var(--e-shadow-sm);
}

.e-card--transparent {
  background: transparent;
  border-color: transparent;
  box-shadow: none;
}

.e-card__body {
  display: flex;
  flex-direction: column;
  gap: var(--e-space-4);
  padding: var(--e-space-6);
}

.e-card--flush > .e-card__body {
  padding: 0;
}

.e-card__footer {
  display: flex;
  justify-content: flex-end;
  padding: var(--e-space-4) var(--e-space-6);
  padding-top: 0px;

  flex-direction: column;
  gap: var(--e-space-4);
}

.e-card__footer--skeleton {
  flex-direction: row;
  justify-content: space-between;
  gap: var(--e-space-3);
}
</style>
