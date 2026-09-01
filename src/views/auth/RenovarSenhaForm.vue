<script setup>
import { ref } from "vue";

const senhaAtual = ref("");
const novaSenha = ref("");
</script>

<template>
  <form class="auth-form" @submit.prevent>
    <h1>Renovar senha</h1>

    <label for="senha-atual">Senha atual</label>
    <input id="senha-atual" v-model="senhaAtual" type="password" autocomplete="current-password" />

    <label for="nova-senha">Nova senha</label>
    <input id="nova-senha" v-model="novaSenha" type="password" autocomplete="new-password" />

    <button type="submit">Salvar</button>
  </form>
</template>

<style lang="scss" scoped>
.auth-form {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  max-width: 320px;
}
</style>
