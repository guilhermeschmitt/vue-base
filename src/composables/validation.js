import { computed, ref, unref } from "vue";

export function useValidation({ schema, data, additionalContext } = {}) {
  const errors = ref({});
  const isValid = computed(() => Object.keys(errors.value).length === 0);

  function clearErrors() {
    errors.value = {};
  }

  async function validate() {
    const yupSchema = unref(schema);

    if (!yupSchema) {
      clearErrors();
      return true;
    }

    try {
      await yupSchema.validate(unref(data), {
        abortEarly: false,
        context: unref(additionalContext),
      });

      clearErrors();
      return true;
    } catch (error) {
      const fieldErrors = {};

      if (error.inner && error.inner.length) {
        error.inner.forEach((issue) => {
          if (issue.path && !fieldErrors[issue.path]) {
            fieldErrors[issue.path] = issue.message;
          }
        });
      } else if (error.path) {
        fieldErrors[error.path] = error.message;
      }

      errors.value = fieldErrors;
      return false;
    }
  }

  return {
    validate,
    errors,
    isValid,
    clearErrors,
  };
}

// Erro de campo aninhado (ex.: um yup.object() dentro de outro, tipo
// `address: yup.object({ zipCode: ... })`) vem em `errors` como uma chave
// só, com ponto (`"address.zipCode"`) — não como `errors.address.zipCode`.
// Isso funciona bem pra campo simples (`:error="errors?.campo"`), mas quebra
// na hora de repassar pra um componente que agrupa vários campos com um
// `errors` próprio (ex.: `EAddress`, que espera `{ zipCode, street, ... }`).
// `scopeErrors` recorta as chaves de um prefixo e devolve só o pedaço,
// sem o prefixo: `scopeErrors(errors, 'address')` vira `{ zipCode: '...' }`.
export function scopeErrors(errors, prefix) {
  if (!errors) return {};

  const prefixWithDot = `${prefix}.`;
  const scoped = {};

  Object.entries(errors).forEach(([key, message]) => {
    if (key.startsWith(prefixWithDot)) {
      scoped[key.slice(prefixWithDot.length)] = message;
    }
  });

  return scoped;
}
