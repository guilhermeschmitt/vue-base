<script setup>
import { useAppInfo } from '../../../composables/appInfo';

/**
 * AuthCard — moldura visual compartilhada pelas telas de autenticação
 * (LoginForm, EsqueciSenhaForm, RecuperarSenhaForm) — não é um componente
 * público da lib (fora de `src/components/`, não registrado em
 * `plugins/components.js`), é só a peça repetida entre elas, mesmo espírito
 * de `src/components/form/internal/` (EFieldMessage/ECheckboxBox).
 *
 * Mostra o logo/nome da empresa acima do card (via `useAppInfo()`, se
 * `Core.init` tiver recebido `company`) — mesma fonte de dados que o
 * `ESidebarMenu` já usa, então a marca fica consistente entre a área
 * autenticada e as telas públicas sem nenhuma configuração a mais.
 */
defineProps({
  title: {
    type: String,
    required: true,
  },
  subtitle: {
    type: String,
    default: '',
  },
});

const { appInfo } = useAppInfo();
</script>

<template>
  <div class="auth-card">
    <div v-if="appInfo.company?.name || appInfo.company?.logo" class="auth-card__brand">
      <img v-if="appInfo.company?.logo" :src="appInfo.company.logo" :alt="appInfo.company?.name" />
      <span v-if="appInfo.company?.name">{{ appInfo.company.name }}</span>
    </div>

    <div class="auth-card__box">
      <h1 class="auth-card__title">{{ title }}</h1>
      <p v-if="subtitle" class="auth-card__subtitle">{{ subtitle }}</p>

      <slot />
    </div>
  </div>
</template>

<style lang="scss" scoped>
.auth-card {
  display: flex;
  flex-direction: column;
  gap: var(--e-space-6);
}

.auth-card__brand {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--e-space-3);
  color: var(--e-color-text);
  font-size: var(--e-font-size-lg);
  font-weight: var(--e-font-weight-semibold);
}

.auth-card__brand img {
  width: 32px;
  height: 32px;
}

.auth-card__box {
  padding: var(--e-space-8);
  background: var(--e-color-surface);
  border: 1px solid var(--e-color-border);
  border-radius: var(--e-radius-lg);
  box-shadow: var(--e-shadow-md);
}

.auth-card__title {
  margin: 0 0 var(--e-space-2);
  font-size: var(--e-font-size-xl);
  font-weight: var(--e-font-weight-semibold);
  color: var(--e-color-text);
}

.auth-card__subtitle {
  margin: 0 0 var(--e-space-6);
  color: var(--e-color-text-secondary);
  font-size: var(--e-font-size-sm);
}
</style>
