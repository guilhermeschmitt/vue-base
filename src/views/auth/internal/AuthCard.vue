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
  subtitle: {
    type: String,
    default: '',
  },
});

const { appInfo } = useAppInfo();
</script>

<template>
  <div class="auth-card">
    <div class="auth-card__box">
      <div v-if="appInfo.company?.name || appInfo.company?.logo" class="auth-card__brand">
        <img v-if="appInfo.company?.logo" :src="appInfo.company.logo" :alt="appInfo.company?.name" />
        <span v-if="appInfo.company?.name">{{ appInfo.company.name }}</span>
      </div>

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
  // Glass: superfície translúcida + blur, no lugar do card opaco padrão —
  // `color-mix`/blur já são usados em outras partes da lib (ex. EStatusBadge),
  // mantém a mesma técnica em vez de introduzir alfa fixo hardcoded.
  background: color-mix(in srgb, var(--e-color-surface-raised) 72%, transparent);
  border: 1px solid color-mix(in srgb, var(--e-color-primary) 24%, var(--e-color-border));
  border-radius: var(--e-radius-xl);
  box-shadow: var(--e-shadow-xl);
  backdrop-filter: blur(20px) saturate(160%);
  -webkit-backdrop-filter: blur(20px) saturate(160%);
}

.auth-card__subtitle {
  text-transform: uppercase;
  text-align: center;
  margin: var(--e-space-6) 0;
  color: var(--e-color-text-secondary);
  font-size: var(--e-font-size-xs);
}
</style>
