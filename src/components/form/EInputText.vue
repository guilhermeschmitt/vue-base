<script setup>
import { computed } from 'vue';
import EInputWrapper from './EInputWrapper.vue';
import { useFormDisabled } from '../../composables/formDisabled';

defineOptions({ inheritAttrs: false });

/**
 * EInputText — campo de texto simples.
 *
 * O valor é controlado via `v-model` — não precisa passar um
 * `@update:model-value` manual. Qualquer outro listener nativo (`@change`,
 * `@blur`, `@keydown`, ...) ou atributo (`placeholder`, `maxlength`, ...)
 * passado ao componente cai automaticamente no `<input>` interno, já que
 * não é uma prop declarada aqui.
 *
 * @example
 * <EInputText id="username" label="Username" required v-model="form.username" :error="errors?.username" />
 */
const props = defineProps({
  /** Id do campo — associa o label ao input e conecta a mensagem de erro/ajuda via aria-describedby. */
  id: {
    type: String,
    default: undefined,
  },

  /** Texto do label, exibido dentro da caixa, acima do input. */
  label: {
    type: String,
    default: '',
  },

  /** Marca o campo como obrigatório: exibe um "*" vermelho ao lado do label. */
  required: {
    type: Boolean,
    default: false,
  },

  /** Mensagem de erro — deixa o label e a borda vermelhos e substitui o `help` embaixo do input. */
  error: {
    type: String,
    default: '',
  },

  /** Mensagem de ajuda exibida embaixo do input quando não há `error`. */
  help: {
    type: String,
    default: '',
  },

  /** Desabilita o campo. */
  disabled: {
    type: Boolean,
    default: false,
  },

  /** Mostra um spinner dentro do campo (ex.: sendo preenchido por uma busca assíncrona) — também desabilita a edição enquanto `true`. */
  loading: {
    type: Boolean,
    default: false,
  },
});

const model = defineModel({
  type: String,
  default: '',
});

const formDisabled = useFormDisabled();
const isDisabled = computed(() => props.disabled || formDisabled.value);
</script>

<template>
  <EInputWrapper
    :id="id"
    :label="label"
    :required="required"
    :error="error"
    :help="help"
    :disabled="isDisabled"
    :loading="loading"
  >
    <template #default="{ describedBy, invalid }">
      <input
        :id="id"
        v-model="model"
        type="text"
        autocomplete="off"
        :disabled="isDisabled || loading"
        :aria-describedby="describedBy"
        :aria-invalid="invalid"
        v-bind="$attrs"
      />
    </template>
  </EInputWrapper>
</template>
