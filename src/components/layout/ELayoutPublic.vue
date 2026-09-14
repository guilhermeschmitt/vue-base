<script setup>
/**
 * ELayoutPublic — layout usado por toda rota com `meta.public: true` (login,
 * "esqueci minha senha", recuperar/renovar senha — ver `publicRoutes.js`),
 * onde o usuário ainda não está autenticado. Sem `ESidebarMenu` (não faria
 * sentido mostrar menu de navegação da aplicação pra quem ainda não entrou)
 * — só o conteúdo, centralizado na tela.
 *
 * Não é chamado diretamente por quem consome a lib — `ELayout` é quem
 * escolhe renderizar este componente (ou `ELayoutAuthenticated`) conforme a
 * rota atual.
 *
 * @example
 * <ELayoutPublic>
 *   <RouterView />
 * </ELayoutPublic>
 */
</script>

<template>
  <div class="e-layout-public">
    <div class="e-layout-public__content">
      <slot />
    </div>
  </div>
</template>

<style lang="scss" scoped>
.e-layout-public {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  padding: var(--e-space-6);
  background: var(--e-color-bg);
  overflow: hidden;
  box-sizing: border-box;
}

// Glow ambiente atrás do card — usa as cores primary/secondary da própria
// identidade "Teal & Bronze" (ver tokens.scss), então acompanha o tema
// claro/escuro sozinho. Deriva de uma deriva lenta (`e-auth-glow-drift`) em
// vez de um fundo animado via WebGL/canvas — mesmo clima "vivo" do
// glassmorphism, sem o custo de um shader.
.e-layout-public::before,
.e-layout-public::after {
  content: '';
  position: absolute;
  width: 60vmax;
  height: 60vmax;
  border-radius: var(--e-radius-full);
  filter: blur(80px);
  opacity: 0.35;
  pointer-events: none;
  animation: e-auth-glow-drift 18s var(--e-ease) infinite alternate;
}

.e-layout-public::before {
  top: -20vmax;
  left: -10vmax;
  background: var(--e-color-primary);
}

.e-layout-public::after {
  right: -15vmax;
  bottom: -25vmax;
  background: var(--e-color-secondary);
  animation-duration: 22s;
  animation-direction: alternate-reverse;
}

@keyframes e-auth-glow-drift {
  from {
    transform: translate(0, 0) scale(1);
  }
  to {
    transform: translate(6vmax, 4vmax) scale(1.15);
  }
}

@media (prefers-reduced-motion: reduce) {
  .e-layout-public::before,
  .e-layout-public::after {
    animation: none;
  }
}

.e-layout-public__content {
  position: relative;
  z-index: 1;
  width: 100%;
  max-width: 400px;
}
</style>
