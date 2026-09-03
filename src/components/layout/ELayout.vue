<script setup>
import EModalContainer from '../overlay/EModalContainer.vue';
import EToast from '../overlay/EToast.vue';

/**
 * ELayout — layout base da aplicação hospedeira. Renderiza o conteúdo
 * passado (tipicamente o `<RouterView />`) e, junto, monta o
 * `EModalContainer` e o `EToast` — as duas peças "singleton" que
 * `useModal()`/`useToast()` precisam ter em algum lugar da árvore pra
 * funcionar (ver JSDoc de `EModalContainer.vue`/`EToast.vue`).
 *
 * Colocar isso uma vez perto da raiz da app substitui a necessidade de
 * lembrar de adicionar `<EModalContainer />`/`<EToast />` manualmente.
 *
 * Pensado como o primeiro de uma futura família de layouts (`ELayoutAuth`,
 * `ELayoutAuthenticated`, etc.) — por enquanto só isso mesmo, sem nenhuma
 * estrutura visual própria (sem header/sidebar/nada opinativo).
 *
 * @example
 * <ELayout>
 *   <RouterView />
 * </ELayout>
 */
</script>

<template>
  <slot />
  <EModalContainer />
  <EToast />
</template>
