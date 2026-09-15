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
 * `ESidebarMenu` (o botão de logout do menu não chama `Core.auth.logout()`
 * sozinho — só emite o evento; é a app hospedeira que decide o que fazer,
 * tipicamente navegando pra `base.logout`, ver `publicRoutes.js`).
 *
 * @example
 * <ELayoutAuthenticated @logout="onLogout">
 *   <RouterView />
 * </ELayoutAuthenticated>
 */

// TODO: `registerRouterGuards` (src/router/guards.js) já protege a rota
// catch-all (`base.not-found`, sem sessão válida) e qualquer rota com
// `meta.permission` (sem a role exigida) — mas nenhuma rota autenticada
// "comum" (sem `meta.permission`) é bloqueada por falta de sessão ainda.
// Quando isso for endereçado, entra aqui (ou no próprio guard):
//
// import { useRouter } from 'vue-router';
// const router = useRouter();
// if (!Core.auth?.isAuthenticated) {
//   router.replace({ name: 'base.login' });
// }

import { ref } from 'vue';
import ESidebarMenu from '../menu/ESidebarMenu.vue';

defineEmits(['logout']);

const collapsed = ref(false);
</script>

<template>
  <div class="e-layout-authenticated">
    <a href="#e-layout-authenticated-content" class="e-layout-authenticated__skip-link">Pular para o conteúdo</a>

    <ESidebarMenu v-model:collapsed="collapsed" @logout="$emit('logout')" />

    <div id="e-layout-authenticated-content" class="e-layout-authenticated__content" tabindex="-1">
      <slot />
    </div>
  </div>
</template>

<style lang="scss" scoped>
.e-layout-authenticated {
  display: flex;
  min-height: 100vh;
}

// Some visualmente (clip pra 1px, técnica padrão de "sr-only") até ganhar
// foco via Tab — é sempre o primeiro elemento focável da página, antes do
// próprio ESidebarMenu, pra quem navega por teclado/leitor de tela pular
// direto pro conteúdo sem passar por todo o menu a cada troca de página.
.e-layout-authenticated__skip-link {
  position: absolute;
  top: 0;
  left: 0;
  z-index: var(--e-z-toast);
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  padding: var(--e-space-3) var(--e-space-4);
  background: var(--e-color-surface);
  color: var(--e-color-primary);
  border: 1px solid var(--e-color-border);
  border-radius: 0 0 var(--e-radius-md) 0;

  &:focus {
    width: auto;
    height: auto;
    overflow: visible;
    clip: auto;
  }

  &:focus-visible {
    outline: 2px solid var(--e-color-primary-border);
    outline-offset: 2px;
  }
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
