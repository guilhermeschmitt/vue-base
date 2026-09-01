<script setup>
import { ref } from "vue";

defineProps({
  query: String,
});

const novaSenha = ref("");
const confirmarSenha = ref("");
</script>

<template>
  <form class="auth-form" @submit.prevent>
    <h1>Recuperar senha</h1>

    <label for="nova-senha">Nova senha</label>
    <input id="nova-senha" v-model="novaSenha" type="password" autocomplete="new-password" />

    <label for="confirmar-senha">Confirmar senha</label>
    <input id="confirmar-senha" v-model="confirmarSenha" type="password" autocomplete="new-password" />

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
