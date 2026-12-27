<script setup>
import { computed } from 'vue';
import { START_LOCATION, useRoute, useRouter } from 'vue-router';
import EModalContainer from '../overlay/EModalContainer.vue';
import EToast from '../overlay/EToast.vue';
import ELayoutAuthenticated from './ELayoutAuthenticated.vue';
import ELayoutBlank from './ELayoutBlank.vue';
import ELayoutPublic from './ELayoutPublic.vue';

/**
 * ELayout — ponto único de layout da aplicação hospedeira. Decide sozinho,
 * pela rota atual (`route.meta.public` — mesma convenção de
 * `publicRoutes.js`, onde toda rota pública já tem `meta: { public: true }`),
 * se o `<RouterView />` (que ele já renderiza por dentro, não recebe mais
 * como slot) entra dentro do `ELayoutAuthenticated` (menu lateral + área de
 * conteúdo) ou do `ELayoutPublic` (sem menu, conteúdo centralizado — telas
 * de login/recuperação de senha).
 *
 * Também monta `EModalContainer`/`EToast` (as duas peças "singleton" que
 * `useModal()`/`useToast()` precisam ter em algum lugar da árvore pra
 * funcionar, ver JSDoc de `EModalContainer.vue`/`EToast.vue`) — colocar isso
 * uma vez perto da raiz da app substitui a necessidade de lembrar de
 * adicionar `<RouterView />`, `<EModalContainer />` e `<EToast />` na mão.
 *
 * Repassa pra fora o `logout` emitido pelo botão de logout do
 * `ESidebarMenu` (dentro do `ELayoutAuthenticated`) — ainda não existe
 * autenticação de verdade no projeto, então é só um evento; quem consome
 * decide o que fazer (limpar sessão, navegar pra rota de login, etc.).
 *
 * @example
 * <ELayout @logout="onLogout" />
 */
const route = useRoute();
const router = useRouter();

// `meta.layout: 'blank'` (rota autenticada sem menu, tela inteira — totem, painel) vem antes do padrão.
const layout = computed(() => {
  // Antes da primeira navegação não se sabe o layout: escolher um montaria o menu (e o sino) sem haver sessão.
  if (router.currentRoute.value === START_LOCATION) return null;
  if (route.meta?.public) return ELayoutPublic;
  if (route.meta?.layout === 'blank') return ELayoutBlank;
  return ELayoutAuthenticated;
});

defineEmits(['logout']);
</script>

<template>
  <component :is="layout" v-if="layout" @logout="$emit('logout')">
    <RouterView />
  </component>
  <EModalContainer />
  <EToast />
</template>
