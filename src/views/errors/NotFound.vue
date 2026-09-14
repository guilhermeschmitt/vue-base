<script setup>
import { useRouter } from 'vue-router';
import EIcon from '../../components/icon/EIcon.vue';
import EButton from '../../components/button/EButton.vue';

/**
 * NotFound — página exibida pela rota "catch-all" (`notFoundRoute`, ver
 * `src/router/notFoundRoute.js`) para qualquer URL sem rota correspondente.
 * Sem `meta.public`, então `ELayout` renderiza dentro do
 * `ELayoutAuthenticated` (com `ESidebarMenu`) — só é alcançada de fato por
 * quem já está autenticado, já que o guard em `registerRouterGuards`
 * (`src/router/guards.js`) redireciona pra `base.login` antes de chegar
 * aqui quando não há sessão válida.
 */
const router = useRouter();

function goHome() {
  router.push('/');
}
</script>

<template>
  <div class="not-found">
    <EIcon icon="search_off" size="large" class="not-found__icon" />
    <p class="not-found__code">404</p>
    <h1 class="not-found__title">Página não encontrada</h1>
    <p class="not-found__subtitle">O endereço acessado não existe ou foi movido.</p>
    <EButton label="Voltar para o início" prepend-icon="home" @click="goHome" />
  </div>
</template>

<style lang="scss" scoped>
.not-found {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--e-space-3);
  min-height: 60vh;
  padding: var(--e-space-10) var(--e-space-6);
  text-align: center;
}

.not-found__icon {
  color: var(--e-color-text-disabled);
}

.not-found__code {
  margin: 0;
  font-size: var(--e-font-size-4xl);
  font-weight: var(--e-font-weight-bold);
  color: var(--e-color-primary);
  letter-spacing: var(--e-letter-spacing-tight);
}

.not-found__title {
  margin: 0;
  font-size: var(--e-font-size-xl);
  font-weight: var(--e-font-weight-semibold);
  color: var(--e-color-text);
}

.not-found__subtitle {
  margin: 0 0 var(--e-space-4);
  max-width: 360px;
  color: var(--e-color-text-secondary);
  font-size: var(--e-font-size-sm);
}
</style>
