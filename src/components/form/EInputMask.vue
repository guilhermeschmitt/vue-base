<script setup>
import { computed, nextTick, onMounted, ref, watch } from 'vue';
import EInputWrapper from './EInputWrapper.vue';
import { useFormDisabled } from '../../composables/formDisabled';
import {
  applyMask,
  buildDisplay,
  countMeaningfulBefore,
  extractRawChars,
  isMaskComplete,
  parseMask,
  positionForMeaningfulCount,
  unmaskedValue,
} from '../../utils/inputMask';

defineOptions({ inheritAttrs: false });

/**
 * EInputMask — campo de texto com máscara de digitação, no mesmo padrão do
 * InputMask do PrimeVue (https://primevue.dev/mask/).
 *
 * Sintaxe da `mask`: `9` para dígito, `a` para letra, `*` para alfanumérico,
 * `?` marca o restante da máscara como opcional, qualquer outro caractere
 * (`(`, `)`, `-`, `/`, `.`, espaço, ...) é literal — inserido automaticamente,
 * não digitável. Ex.: `"(999) 999-9999"` (telefone), `"99/99/9999"` (data),
 * `"999.999.999-99"` (CPF), `"999?99"` (5 dígitos, os 2 últimos opcionais).
 *
 * Por padrão o `v-model` recebe o valor já mascarado (com os literais); com
 * `unmask: true`, recebe só os caracteres digitados, sem a máscara.
 *
 * @example
 * <EInputMask id="telefone" label="Telefone" mask="(999) 999-9999" v-model="form.telefone" />
 *
 * @example Valor sem máscara no v-model
 * <EInputMask id="cpf" label="CPF" mask="999.999.999-99" unmask v-model="form.cpf" />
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

  /** Padrão da máscara (ex.: `"(999) 999-9999"`). Ver a sintaxe no JSDoc acima. */
  mask: {
    type: String,
    required: true,
  },

  /** Texto exibido quando o campo está vazio. */
  placeholder: {
    type: String,
    default: '',
  },

  /** Se `true`, o `v-model` recebe só os caracteres digitados, sem os literais da máscara. */
  unmask: {
    type: Boolean,
    default: false,
  },

  /** Se `true` (padrão), limpa o campo ao perder o foco quando a máscara não foi totalmente preenchida. */
  autoClear: {
    type: Boolean,
    default: true,
  },
});

const model = defineModel({
  type: String,
  default: '',
});

const inputRef = ref(null);
const slots = computed(() => parseMask(props.mask));

const formDisabled = useFormDisabled();
const isDisabled = computed(() => props.disabled || formDisabled.value);

let tokenValues = [];

function emitModel() {
  model.value = props.unmask ? unmaskedValue(tokenValues) : buildDisplay(slots.value, tokenValues);
}

function syncFromModel() {
  const rawChars = extractRawChars(model.value);
  tokenValues = applyMask(slots.value, rawChars);

  if (inputRef.value) {
    inputRef.value.value = buildDisplay(slots.value, tokenValues);
  }
}

watch(
  () => model.value,
  () => {
    if (document.activeElement !== inputRef.value) {
      syncFromModel();
    }
  },
);

watch(() => props.mask, syncFromModel);

onMounted(syncFromModel);

function onInput(event) {
  const el = event.target;
  const cursorPos = el.selectionStart ?? el.value.length;
  const rawValue = el.value;

  const meaningfulBeforeCursor = countMeaningfulBefore(rawValue, cursorPos);

  tokenValues = applyMask(slots.value, extractRawChars(rawValue));
  const display = buildDisplay(slots.value, tokenValues);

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
  const hasAnyValue = tokenValues.some((value) => value !== null && value !== undefined);
  if (!hasAnyValue) return;

  if (props.autoClear && !isMaskComplete(slots.value, tokenValues)) {
    tokenValues = tokenValues.map(() => null);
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
