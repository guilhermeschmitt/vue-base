import { computed, ref, unref, watch } from 'vue';

function fieldMatchesErrorKey(errorKey, field) {
  return errorKey === field || errorKey.startsWith(`${field}.`);
}

export function useValidation({ schema, data, additionalContext } = {}) {
  const errors = ref({});
  const isValid = computed(() => Object.keys(errors.value).length === 0);

  // Fica `true` assim que `validate()` roda pela primeira vez (sucesso ou
  // falha, não importa) — é o que liga a revalidação automática do watcher
  // abaixo. `clearErrors()` volta com `false` (ex.: `useForm.reset()`), pra
  // um formulário recém-resetado não ficar revalidando a cada tecla antes
  // do usuário sequer tentar salvar uma vez.
  const validated = ref(false);

  // Lembra o último `fields` passado pra `validate()` — o watcher abaixo
  // revalida repetindo esse mesmo subconjunto a cada mudança, em vez de
  // sempre validar o schema inteiro (ver JSDoc de `validate` abaixo).
  let lastFields = null;

  function clearErrors() {
    errors.value = {};
    validated.value = false;
    lastFields = null;
  }

  // `fields`, quando passado, restringe a validação só a esses campos de
  // topo do schema (via `yupSchema.pick(fields)`, do yup) — pensado pra
  // validar só o step atual de um `EStepper` antes de liberar "Próximo",
  // sem reprovar campos obrigatórios de outros steps que o usuário ainda
  // nem viu. Só os erros desses campos são tocados (limpos e repopulados);
  // erros de outros campos, validados numa chamada anterior, permanecem
  // intactos. Sem `fields` (chamada normal, ex. no submit final do
  // `useForm`), valida o schema inteiro, como sempre.
  async function validate(fields) {
    validated.value = true;
    lastFields = fields && fields.length ? fields : null;

    const yupSchema = unref(schema);

    if (!yupSchema) {
      errors.value = {};
      return true;
    }

    const targetSchema = lastFields ? yupSchema.pick(lastFields) : yupSchema;

    const withoutTouchedFields = (current) => {
      if (!lastFields) return {};

      const next = { ...current };
      Object.keys(next).forEach((key) => {
        if (lastFields.some((field) => fieldMatchesErrorKey(key, field))) delete next[key];
      });
      return next;
    };

    try {
      await targetSchema.validate(unref(data), {
        abortEarly: false,
        context: unref(additionalContext),
      });

      errors.value = withoutTouchedFields(errors.value);
      return true;
    } catch (error) {
      const fieldErrors = withoutTouchedFields(errors.value);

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

  // Antes da primeira tentativa (`validated` ainda `false`), editar os
  // campos não faz nada — só o clique em salvar valida. Depois da primeira
  // tentativa (com erro ou não), qualquer alteração revalida sozinha,
  // repetindo o mesmo `fields` da última chamada (`lastFields` — `undefined`
  // se a última foi uma validação cheia), então um erro já exibido some
  // assim que o campo é corrigido, sem precisar clicar em salvar de novo, e
  // sem validar campos de um step que o usuário ainda nem visitou.
  watch(
    () => unref(data),
    () => {
      if (validated.value) validate(lastFields ?? undefined);
    },
    { deep: true },
  );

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
