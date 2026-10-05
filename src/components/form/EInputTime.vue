<script setup>
import { computed } from 'vue';
import EInputWrapper from './EInputWrapper.vue';
import { useFormDisabled } from '../../composables/formDisabled';

defineOptions({ inheritAttrs: false });

/**
 * EInputTime — campo de hora (o `<input type="time">` nativo dentro do `EInputWrapper`: o seletor e o formato 12/24 h
 * vêm do navegador/sistema, e o teclado funciona em cada parte da hora).
 *
 * O `v-model` é a hora em `"HH:mm"` (24 h) ou `''`. Também aceita `"HH:mm:ss"` (`LocalTime` de API Java) na leitura,
 * sem converter antes; ao escrever, sempre emite `"HH:mm"`.
 *
 * @example
 * <EInputTime id="start" label="Starts at" required v-model="form.startTime" :error="errors.startTime" />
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

  /** Intervalo das setas do seletor, em minutos (o campo continua aceitando qualquer minuto digitado). */
  step: {
    type: Number,
    default: 5,
  },
});

const model = defineModel({
  type: String,
  default: '',
});

// "09:00:00" (LocalTime) → "09:00": o input nativo com step em minutos não mostra segundos.
const value = computed({
  get: () => (model.value ? model.value.slice(0, 5) : ''),
  set: (next) => {
    model.value = next ? next.slice(0, 5) : '';
  },
});

const formDisabled = useFormDisabled();
const isDisabled = computed(() => props.disabled || formDisabled.value);
</script>

<template>
  <EInputWrapper :id="id" :label="label" :required="required" :error="error" :help="help" :disabled="isDisabled">
    <template #default="{ describedBy, invalid }">
      <input
        :id="id"
        v-model="value"
        class="e-input-time"
        type="time"
        :step="step * 60"
        :disabled="isDisabled"
        :aria-describedby="describedBy"
        :aria-invalid="invalid"
        v-bind="$attrs"
      />
    </template>
  </EInputWrapper>
</template>

<style lang="scss" scoped>
.e-input-time {
  font-variant-numeric: tabular-nums;

  // O ícone do seletor nativo (a cor segue o `color-scheme` do tema).
  &::-webkit-calendar-picker-indicator {
    opacity: 0.6;
    cursor: pointer;
  }
}
</style>
