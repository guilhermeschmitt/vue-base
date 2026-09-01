<script setup>
import { ref } from "vue";

const email = ref("");
</script>

<template>
  <form class="auth-form" @submit.prevent>
    <h1>Esqueci minha senha</h1>

    <label for="email">E-mail</label>
    <input id="email" v-model="email" type="email" autocomplete="username" />

    <button type="submit">Enviar</button>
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
