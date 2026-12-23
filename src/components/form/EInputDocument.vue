<script setup>
import { computed, nextTick, onMounted, ref, watch } from 'vue';
import EInputWrapper from './EInputWrapper.vue';
import { documentFormatter } from '../../utils/documentFormatter';
import { countMeaningfulBefore, extractRawChars, positionForMeaningfulCount } from '../../utils/inputMask';
import { useFormDisabled } from '../../composables/formDisabled';

defineOptions({ inheritAttrs: false });

/**
 * EInputDocument — campo de CPF/CNPJ que aplica a máscara sozinho assim que
 * a quantidade de caracteres digitados bate com a de um CPF (11) ou de um
 * CNPJ (14, incluindo o novo CNPJ alfanumérico da Receita — letras são
 * aceitas e maiusculizadas automaticamente enquanto digita). Enquanto a
 * quantidade não bate com nenhum dos dois, mostra os caracteres crus, sem
 * pontuação nenhuma (`documentFormatter`, mesma função usada aqui e em
 * outros lugares da lib, faz exatamente essa checagem de tamanho).
 *
 * Ao perder o foco (`blur`), se o valor final não tiver nem 11 nem 14
 * caracteres (ou seja, não é um CPF nem um CNPJ completo), o campo é limpo
 * por completo.
 *
 * Por padrão o `v-model` recebe o valor **com** a pontuação da máscara
 * (`"123.456.789-01"`); com `unmask`, recebe só os caracteres digitados,
 * sem pontuação (`"12345678901"`).
 *
 * Não valida o dígito verificador — só formata/limpa pelo tamanho. Para
 * validar de verdade, use `yup.string().document()` (ver
 * `src/utils/yupExtensions.js`).
 *
 * @example
 * <EInputDocument id="cpfCnpj" label="CPF/CNPJ" v-model="form.cpfCnpj" />
 *
 * @example Sem pontuação no v-model
 * <EInputDocument id="cpfCnpj" label="CPF/CNPJ" unmask v-model="form.cpfCnpj" />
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

  /** Texto exibido quando o campo está vazio. */
  placeholder: {
    type: String,
    default: '',
  },

  /** Se `true`, o `v-model` recebe só os caracteres digitados, sem a pontuação da máscara. */
  unmask: {
    type: Boolean,
    default: false,
  },
});

const model = defineModel({
  type: String,
  default: '',
});

const inputRef = ref(null);

const formDisabled = useFormDisabled();
const isDisabled = computed(() => props.disabled || formDisabled.value);

// Só os caracteres "crus" (sem pontuação), letras já maiusculizadas — o
// mesmo formato que `documentFormatter` espera receber.
let rawChars = '';

function emitModel() {
  model.value = props.unmask ? rawChars : documentFormatter(rawChars);
}

function syncFromModel() {
  rawChars = extractRawChars(model.value)
    .map((char) => char.toUpperCase())
    .slice(0, 14)
    .join('');

  if (inputRef.value) {
    inputRef.value.value = documentFormatter(rawChars);
  }
}

watch(
  () => model.value,
  () => {
    if (document.activeElement !== inputRef.value) syncFromModel();
  },
);

onMounted(syncFromModel);

function onInput(event) {
  const el = event.target;
  const cursorPos = el.selectionStart ?? el.value.length;
  const rawValue = el.value;

  const meaningfulBeforeCursor = countMeaningfulBefore(rawValue, cursorPos);

  rawChars = extractRawChars(rawValue)
    .map((char) => char.toUpperCase())
    .slice(0, 14)
    .join('');
  const display = documentFormatter(rawChars);

  el.value = display;

  const newCursorPos = positionForMeaningfulCount(display, meaningfulBeforeCursor);
  nextTick(() => {
    if (document.activeElement === el) {
      el.setSelectionRange(newCursorPos, newCursorPos);
    }
  });

  emitModel();
}

function onBlur() {
  if (rawChars.length > 0 && rawChars.length !== 11 && rawChars.length !== 14) {
    rawChars = '';
    if (inputRef.value) inputRef.value.value = '';
    emitModel();
  }
}
</script>

<template>
  <EInputWrapper :id="id" :label="label" :required="required" :error="error" :help="help" :disabled="isDisabled">
    <template #default="{ describedBy, invalid }">
      <input
        :id="id"
        ref="inputRef"
        type="text"
        inputmode="text"
        autocomplete="off"
        spellcheck="false"
        :disabled="isDisabled"
        :placeholder="placeholder"
        :aria-describedby="describedBy"
        :aria-invalid="invalid"
        v-bind="$attrs"
        @input="onInput"
        @blur="onBlur"
      />
    </template>
  </EInputWrapper>
</template>
