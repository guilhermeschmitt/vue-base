<script setup>
import { reactive, ref } from 'vue';
import { useRouter, RouterLink } from 'vue-router';
import * as yup from 'yup';
import Core from '../../Core';
import { useValidation } from '../../composables/validation';
import { useToast } from '../../composables/toast';
import EInputText from '../../components/form/EInputText.vue';
import EInputPassword from '../../components/form/EInputPassword.vue';
import EButton from '../../components/button/EButton.vue';
import AuthCard from './internal/AuthCard.vue';

const router = useRouter();
const toast = useToast();

const form = reactive({ email: '', password: '' });
const loading = ref(false);

// Segunda etapa (segundo fator ligado): o desafio devolvido pelo login.
const challenge = ref(null);
const code = ref('');
const useRecovery = ref(false);
const codeError = ref('');

const schema = yup.object({
  email: yup.string().email('Informe um e-mail válido.').required('Informe seu e-mail.'),
  password: yup.string().required('Informe sua senha.'),
});

const { validate, errors } = useValidation({ schema, data: form });

// POST /api/auth/login. Um 401 aqui é
// sempre credencial inválida (não token vencido, não há token ainda) — ver
// `AuthService.login`/`HttpRequest.js`.
async function onSubmit() {
  if (!(await validate())) return;

  loading.value = true;
  try {
    const result = await Core.auth.login(form.email, form.password);
    if (result.twoFactorRequired) {
      challenge.value = result.challenge;
      useRecovery.value = false;
      resetCode();
    } else enter();
  } catch (error) {
    toast.error(error.response?.data?.message || 'E-mail ou senha inválidos.');
  } finally {
    loading.value = false;
  }
}

// O destino que o guarda de rota guardou, ou a raiz. `router.push` só navega dentro da app.
function enter() {
  const { redirect } = router.currentRoute.value.query;
  router.push(typeof redirect === 'string' ? redirect : '/');
}

function resetCode() {
  code.value = '';
  codeError.value = '';
}

function toggleRecovery() {
  useRecovery.value = !useRecovery.value;
  resetCode();
}

function backToPassword() {
  challenge.value = null;
  resetCode();
}

async function onSubmitCode() {
  const typed = code.value.replace(/\s/g, '');
  if (!typed) {
    codeError.value = 'Type the code.';
    return;
  }

  loading.value = true;
  codeError.value = '';
  try {
    await Core.auth.loginWithTwoFactor(challenge.value, typed);
    enter();
  } catch (error) {
    const status = error.response?.status;
    if (status === 401) {
      // Desafio vencido ou já usado: só entrando de novo.
      backToPassword();
      toast.error('Your sign-in expired. Enter your password again.');
    } else if (status === 403) codeError.value = error.response.data?.message || 'Sign-in is not allowed.';
    else if (status === 429) codeError.value = 'Too many attempts. Wait a few minutes and try again.';
    else if (status === 400) codeError.value = "That code didn't work. Check it and try again.";
    else codeError.value = 'Could not sign in. Try again.';
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <AuthCard subtitle="Welcome back!">
    <form v-if="challenge" novalidate class="auth-form" @submit.prevent="onSubmitCode">
      <EInputText
        id="login-code"
        :key="useRecovery ? 'recovery' : 'app'"
        v-model="code"
        :label="useRecovery ? 'Recovery code' : 'Authentication code'"
        :help="useRecovery ? 'Each recovery code works once.' : 'The code shown by your authenticator app.'"
        :inputmode="useRecovery ? 'text' : 'numeric'"
        autocomplete="one-time-code"
        required
        :error="codeError"
      />

      <EButton
        native-type="submit"
        label="Verify"
        loading-label="Loading..."
        :loading="loading"
        class="auth-form__submit"
      />

      <button type="button" class="auth-form__link" @click="toggleRecovery">
        {{ useRecovery ? 'Use the authenticator app' : 'Use a recovery code' }}
      </button>
      <button type="button" class="auth-form__link" @click="backToPassword">Back to sign in</button>
    </form>

    <form v-else novalidate class="auth-form" @submit.prevent="onSubmit">
      <EInputText
        id="login-email"
        v-model="form.email"
        label="E-mail"
        required
        :error="errors?.email"
        autocomplete="username"
      />

      <EInputPassword
        id="login-password"
        v-model="form.password"
        label="Password"
        required
        :error="errors?.password"
        autocomplete="current-password"
      />

      <EButton
        native-type="submit"
        label="Login"
        loading-label="Loading..."
        :loading="loading"
        class="auth-form__submit"
      />

      <RouterLink :to="{ name: 'base.esqueci-senha' }" class="auth-form__link">Forgot password?</RouterLink>
    </form>
  </AuthCard>
</template>

<style lang="scss" scoped>
.auth-form {
  display: flex;
  flex-direction: column;
  gap: var(--e-space-4);
}

.auth-form__link {
  align-self: center;
  font-size: var(--e-font-size-xs);
  color: var(--e-color-primary);
  text-decoration: none;
}

button.auth-form__link {
  border: 0;
  padding: 0;
  background: transparent;
  font-family: inherit;
  cursor: pointer;
}

.auth-form__link:hover {
  text-decoration: underline;
}

.auth-form__submit {
  width: 100%;
  text-transform: uppercase;
}
</style>
