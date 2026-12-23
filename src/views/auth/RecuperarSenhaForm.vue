<script setup>
import { reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import * as yup from 'yup';
import Core from '../../Core';
import { useValidation } from '../../composables/validation';
import { useToast } from '../../composables/toast';
import EInputPassword from '../../components/form/EInputPassword.vue';
import EButton from '../../components/button/EButton.vue';
import AuthCard from './internal/AuthCard.vue';

const props = defineProps({
  /** Token do link recebido por e-mail, seja o de recuperação ou o de boas-vindas (primeira senha) (`publicRoutes.js` extrai `?token=` da URL e repassa aqui). */
  token: {
    type: String,
    default: '',
  },
});

const router = useRouter();
const toast = useToast();

const form = reactive({ newPassword: '', confirmPassword: '' });
const loading = ref(false);

// `.password()` (yup, ver yupExtensions.js) já cobre a força mínima exigida
// pelo backend (>= 8 caracteres) e vai além (maiúscula/minúscula/número/
// especial) — `confirmPassword` só existe do lado do cliente, o backend
// (`ResetPasswordRequestDto`) não tem esse campo.
const schema = yup.object({
  newPassword: yup
    .string()
    .password(
      'Use at least 8 characters, with an uppercase letter, a lowercase letter, a number and a special character.',
    )
    .required('Enter a password.'),
  confirmPassword: yup
    .string()
    .oneOf([yup.ref('newPassword')], 'Passwords do not match.')
    .required('Confirm the password.'),
});

const { validate, errors } = useValidation({ schema, data: form });

async function onSubmit() {
  if (!props.token) {
    toast.error('This link is invalid. Use "Forgot password?" on the login page to get a new one.');
    return;
  }

  if (!(await validate())) return;

  loading.value = true;
  try {
    await Core.auth.resetPassword(props.token, form.newPassword);
    toast.success('Password saved. Sign in with your new password.');
    router.push({ name: 'base.login' });
  } catch (error) {
    toast.error(
      error.response?.data?.message ||
        'Could not save the password. The link may have expired: use "Forgot password?" on the login page to get a new one.',
    );
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <AuthCard subtitle="Set a password for your account.">
    <form novalidate class="auth-form" @submit.prevent="onSubmit">
      <EInputPassword
        id="reset-new-password"
        v-model="form.newPassword"
        label="New password"
        required
        :error="errors?.newPassword"
        autocomplete="new-password"
      />

      <EInputPassword
        id="reset-confirm-password"
        v-model="form.confirmPassword"
        label="Confirm password"
        required
        :error="errors?.confirmPassword"
        autocomplete="new-password"
      />

      <EButton
        native-type="submit"
        label="Submit"
        loading-label="Loading..."
        :loading="loading"
        class="auth-form__submit"
      />
    </form>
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
</style>
