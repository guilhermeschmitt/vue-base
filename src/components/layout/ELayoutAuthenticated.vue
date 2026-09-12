<script setup>
/**
 * ELayoutAuthenticated — layout usado por toda rota que NÃO tem
 * `meta.public` (ver `ELayoutPublic` para o caso oposto e `ELayout` para
 * quem decide qual dos dois usar). Monta o `ESidebarMenu` (dados de menu/
 * usuário/empresa vindos de `Core.init`, ver JSDoc do próprio componente) ao
 * lado de uma área de conteúdo, os dois dentro de um container flex: o
 * `ESidebarMenu` fixa a própria largura (`--e-sidebar-width`/
 * `--e-sidebar-width-collapsed`, ver `tokens.scss`) e o conteúdo (`flex: 1`)
 * simplesmente ocupa o que sobra — é o próprio flexbox que redimensiona o
 * conteúdo quando o rail recolhe/expande, sem nenhum cálculo de padding
 * manual e sem o conteúdo poder influenciar o menu de volta.
 *
 * Não é chamado diretamente por quem consome a lib — `ELayout` é quem
 * escolhe renderizar este componente (ou `ELayoutPublic`) conforme a rota
 * atual, e também é quem repassa o evento `logout` emitido pelo
 * `ESidebarMenu` (o botão de logout do menu não faz nada sozinho — ainda
 * não existe autenticação de verdade no projeto, ver TODO abaixo).
 *
 * @example
 * <ELayoutAuthenticated @logout="onLogout">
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

defineEmits(['logout']);

const collapsed = ref(false);
</script>

<template>
  <div class="e-layout-authenticated">
    <ESidebarMenu v-model:collapsed="collapsed" @logout="$emit('logout')" />

    <div class="e-layout-authenticated__content">
      <slot />
    </div>
  </div>
</template>

<style lang="scss" scoped>
.e-layout-authenticated {
  display: flex;
  min-height: 100vh;
}

.e-layout-authenticated__content {
  flex: 1 1 auto;
  // Evita que um filho de conteúdo largo (ex.: uma ETable com muitas
  // colunas) estoure a largura calculada pelo flex e empurre o rail junto -
  // mesmo truque do `minmax(0, 1fr)` do ERow.
  min-width: 0;
  box-sizing: border-box;
  padding: var(--e-space-6);
}
</style>
