<script setup>
import { reactive, ref } from 'vue';
import { RouterLink } from 'vue-router';
import * as yup from 'yup';
import Core from '../../Core';
import { useValidation } from '../../composables/validation';
import { useToast } from '../../composables/toast';
import EInputText from '../../components/form/EInputText.vue';
import EButton from '../../components/button/EButton.vue';
import AuthCard from './internal/AuthCard.vue';

const toast = useToast();

const form = reactive({ email: '' });
const loading = ref(false);
const sent = ref(false);

const schema = yup.object({
  email: yup.string().email('Informe um e-mail válido.').required('Informe seu e-mail.'),
});

const { validate, errors } = useValidation({ schema, data: form });

// POST /api/auth/recover-password sempre responde 200 (mesmo com um e-mail
// que não existe, de propósito — evita confirmar pra quem está tentando se
// quem digitou tem conta ou não), então a mensagem de sucesso é sempre a
// mesma, não importa o e-mail informado.
async function onSubmit() {
  if (!(await validate())) return;

  loading.value = true;
  try {
    await Core.auth.recoverPassword(form.email);
    sent.value = true;
  } catch (error) {
    toast.error(error.response?.data?.message || 'Não foi possível enviar o e-mail de recuperação.');
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <AuthCard subtitle="Enter your email address to receive a password recovery link.">
    <p v-if="sent" class="auth-form__success">
      If the email address provided is registered, you will receive a link to reset your password shortly.
    </p>

    <form v-else novalidate class="auth-form" @submit.prevent="onSubmit">
      <EInputText
        id="recover-email"
        v-model="form.email"
        label="E-mail"
        required
        :error="errors?.email"
        autocomplete="username"
      />

      <EButton
        native-type="submit"
        label="Send"
        loading-label="Loading..."
        :loading="loading"
        class="auth-form__submit"
      />
    </form>

    <RouterLink :to="{ name: 'base.login' }" class="auth-form__back">Return to login</RouterLink>
  </AuthCard>
</template>

<style lang="scss" scoped>
.auth-form {
  display: flex;
  flex-direction: column;
  gap: var(--e-space-4);
}

.auth-form__submit {
  width: 100%;
  text-transform: uppercase;
}

.auth-form__success {
  margin: 0 0 var(--e-space-4);
  padding: var(--e-space-4);
  background: var(--e-color-success-subtle);
  border-radius: var(--e-radius-md);
  color: var(--e-color-success-border);
  font-size: var(--e-font-size-sm);
}

.auth-form__back {
  display: block;
  margin-top: var(--e-space-4);
  text-align: center;
  font-size: var(--e-font-size-xs);
  color: var(--e-color-primary);
  text-decoration: none;
}

.auth-form__back:hover {
  text-decoration: underline;
}
</style>
