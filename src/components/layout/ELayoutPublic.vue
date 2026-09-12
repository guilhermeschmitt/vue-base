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
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  padding: var(--e-space-6);
  background: var(--e-color-bg);
  box-sizing: border-box;
}

.e-layout-public__content {
  width: 100%;
  max-width: 400px;
}
</style>
