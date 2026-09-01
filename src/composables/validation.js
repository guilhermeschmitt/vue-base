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
