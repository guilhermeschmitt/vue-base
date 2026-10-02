<script setup>
/**
 * ELayoutBlank — layout de rota autenticada que ocupa a tela inteira, sem
 * `ESidebarMenu` nem moldura: totem, painel de chamada, qualquer tela que
 * fica exposta ao público num dispositivo da empresa. Escolhido pelo
 * `ELayout` quando a rota tem `meta.layout: 'blank'` (e não é pública — a
 * checagem de `meta.permission` dos guards continua valendo).
 *
 * O conteúdo recebe a viewport inteira (`min-height: 100dvh`) e o fundo do
 * tema; o layout interno é todo da tela.
 *
 * @example
 * { path: '/kiosk', component: Kiosk, meta: { layout: 'blank', permission: 'STAFF' } }
 */
</script>

<template>
  <div class="e-layout-blank">
    <slot />
  </div>
</template>

<style lang="scss" scoped>
.e-layout-blank {
  min-height: 100vh;
  min-height: 100dvh;
  background: var(--e-color-bg);
  color: var(--e-color-text);
}
</style>
