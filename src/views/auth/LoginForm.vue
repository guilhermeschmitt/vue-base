<script setup>
import { ref } from "vue";

const email = ref("");
const senha = ref("");
</script>

<template>
  <form class="auth-form" @submit.prevent>
    <h1>Entrar</h1>

    <label for="email">E-mail</label>
    <input id="email" v-model="email" type="email" autocomplete="username" />

    <label for="senha">Senha</label>
    <input id="senha" v-model="senha" type="password" autocomplete="current-password" />

    <button type="submit">Entrar</button>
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
