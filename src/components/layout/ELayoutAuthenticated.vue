<script setup>
/**
 * ELayoutAuthenticated — layout usado por toda rota que NÃO tem
 * `meta.public` (ver `ELayoutPublic` para o caso oposto e `ELayout` para
 * quem decide qual dos dois usar). Monta o `ESidebarMenu` (dados de menu/
 * usuário/empresa vindos de `Core.init`, ver JSDoc do próprio componente) +
 * uma área de conteúdo à direita, com o `padding-left` sincronizado à
 * largura do rail (`v-model:collapsed`) — os dois lados dessa sincronia
 * (aqui e a largura real do rail em `ESidebarMenu.vue`) leem os mesmos
 * tokens públicos `--e-sidebar-*` (ver `tokens.scss`), então não há nenhum
 * número mágico duplicado entre os dois componentes.
 *
 * Não é chamado diretamente por quem consome a lib — `ELayout` é quem
 * escolhe renderizar este componente (ou `ELayoutPublic`) conforme a rota
 * atual.
 *
 * @example
 * <ELayoutAuthenticated>
 *   <RouterView />
 * </ELayoutAuthenticated>
 */

// TODO: quando existir back-end de autenticação, checar aqui se o usuário
// está logado e redirecionar pra rota pública de login caso não esteja —
// hoje não há nenhuma noção de sessão/token no projeto (mesma situação já
// documentada em `usePermission`/`checkPermissions.js`), então isso fica só
// comentado, pra reativar quando o back-end existir:
//
// import { useRouter } from 'vue-router';
// import { isAuthenticated } from '../../composables/auth'; // ainda não existe
// const router = useRouter();
// if (!isAuthenticated()) {
//   router.replace({ name: 'base.login' });
// }

import { ref } from 'vue';
import ESidebarMenu from '../menu/ESidebarMenu.vue';

const collapsed = ref(false);
</script>

<template>
  <ESidebarMenu v-model:collapsed="collapsed" />

  <div class="e-layout-authenticated__content" :class="{ 'e-layout-authenticated__content--collapsed': collapsed }">
    <slot />
  </div>
</template>

<style lang="scss" scoped>
.e-layout-authenticated__content {
  min-height: 100vh;
  box-sizing: border-box;
  padding: var(--e-space-6) var(--e-space-6) var(--e-space-6)
    calc(var(--e-sidebar-offset) + var(--e-sidebar-width) + var(--e-sidebar-offset));
  // Mesmo token (`--e-transition-slow`) usado pela largura do rail do
  // ESidebarMenu — ver comentário equivalente lá para o porquê.
  transition: padding-left var(--e-transition-slow);
}

.e-layout-authenticated__content--collapsed {
  padding-left: calc(var(--e-sidebar-offset) + var(--e-sidebar-width-collapsed) + var(--e-sidebar-offset));
}
</style>
