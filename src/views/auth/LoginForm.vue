<script setup>
import { reactive, ref } from "vue";
import { useRouter, RouterLink } from "vue-router";
import * as yup from "yup";
import Core from "../../Core";
import { useValidation } from "../../composables/validation";
import { useToast } from "../../composables/toast";
import EInputText from "../../components/form/EInputText.vue";
import EInputPassword from "../../components/form/EInputPassword.vue";
import EButton from "../../components/button/EButton.vue";
import AuthCard from "./internal/AuthCard.vue";

const router = useRouter();
const toast = useToast();

const form = reactive({ email: "", password: "" });
const loading = ref(false);

const schema = yup.object({
  email: yup
    .string()
    .email("Informe um e-mail válido.")
    .required("Informe seu e-mail."),
  password: yup.string().required("Informe sua senha."),
});

const { validate, errors } = useValidation({ schema, data: form });

// Só e-mail + senha (sem 2FA/SSO) — POST /api/auth/login. Um 401 aqui é
// sempre credencial inválida (não token vencido, não há token ainda) — ver
// `AuthService.login`/`HttpRequest.js`.
async function onSubmit() {
  if (!(await validate())) return;

  loading.value = true;
  try {
    await Core.auth.login(form.email, form.password);
    router.push("/");
  } catch (error) {
    toast.error(error.response?.data?.message || "E-mail ou senha inválidos.");
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <AuthCard subtitle="Welcome back!">
    <form novalidate class="auth-form" @submit.prevent="onSubmit">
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

      <RouterLink :to="{ name: 'base.esqueci-senha' }" class="auth-form__link"
        >Forgot password?</RouterLink
      >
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

.auth-form__link:hover {
  text-decoration: underline;
}

.auth-form__submit {
  width: 100%;
  text-transform: uppercase;
}
</style>
