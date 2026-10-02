<script setup>
import { computed, ref, watch } from 'vue';
import EInputWrapper from './EInputWrapper.vue';
import { useFormDisabled } from '../../composables/formDisabled';
import { normalizeHexColor } from '../../utils/color';

defineOptions({ inheritAttrs: false });

/**
 * EInputColor — cor em hexadecimal (`#RRGGBB`), digitada ou escolhida no seletor nativo do navegador.
 *
 * Dentro da caixa do campo: uma amostra da cor (um botão que abre o seletor nativo — o `<input type="color">`
 * fica invisível em cima dela) e o hex num campo de texto. O `v-model` sai sempre em maiúsculas com `#`
 * (`#1F6FEB`); digitar aceita sem `#` e o formato curto (`1f6` vira `#1166FF`) — normaliza a cada tecla quando
 * o valor já é uma cor válida, e no blur arruma o texto. Valor inválido segue cru pro `v-model` (a validação da
 * tela, ex. `yup.string().matches(HEX_COLOR)`, é quem mostra o erro) e a amostra fica hachurada.
 *
 * Atributos não declarados (`placeholder`, `@blur`, ...) caem no campo de texto.
 *
 * @example
 * <EInputColor id="color" label="Color" required v-model="form.color" :error="errors?.color" />
 */
const props = defineProps({
  /** Id do campo de texto — associa o label e conecta a mensagem de erro/ajuda via aria-describedby. */
  id: {
    type: String,
    default: undefined,
  },

  /** Texto do label, exibido dentro da caixa. */
  label: {
    type: String,
    default: '',
  },

  /** Marca o campo como obrigatório: exibe um "*" vermelho ao lado do label. */
  required: {
    type: Boolean,
    default: false,
  },

  /** Mensagem de erro — deixa o label e a borda vermelhos e substitui o `help`. */
  error: {
    type: String,
    default: '',
  },

  /** Mensagem de ajuda exibida embaixo do campo quando não há `error`. */
  help: {
    type: String,
    default: '',
  },

  /** Desabilita o campo (texto e seletor). */
  disabled: {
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

// O texto digitado fica separado do model: "#1f" no meio da digitação não pode virar outra coisa na tela.
const text = ref(model.value || '');
watch(model, (value) => {
  if (normalizeHexColor(text.value) !== value) text.value = value || '';
});

const color = computed(() => normalizeHexColor(model.value));

function onTextInput(event) {
  text.value = event.target.value;
  model.value = normalizeHexColor(text.value) ?? text.value.trim();
}

function onTextBlur() {
  if (color.value) text.value = color.value;
}

// Sem valor, o seletor abre num cinza médio, não no preto: na caixa de cor do Windows, arrastar no quadro muda só
// matiz/saturação, e com luminosidade 0 tudo continua preto — o OK devolvia a mesma cor e nenhum evento disparava.
const PICKER_EMPTY_COLOR = '#808080';
const pickerValue = computed(() => (color.value ? color.value.toLowerCase() : PICKER_EMPTY_COLOR));

// O seletor nativo devolve sempre "#rrggbb". Ouvido no `input` (seletor que muda ao vivo) e no `change`: a caixa de
// cor do Windows (com OK/Cancelar) pode avisar a escolha só pelo `change`, ao confirmar.
function onPick(event) {
  model.value = event.target.value.toUpperCase();
  text.value = model.value;
}

const pickerLabel = computed(() => (props.label ? `${props.label}: escolher cor` : 'Escolher cor'));

// Estilos dos elementos dentro do slot por :style — o reset do EInputWrapper (`all: unset` em :deep(input))
// ganharia de uma classe escopada (mesma técnica do EInputPassword/EInputNumber).
const swatchStyle = computed(() => ({
  position: 'relative',
  flex: '0 0 auto',
  width: '1.25rem',
  height: '1.25rem',
  borderRadius: 'var(--e-radius-sm)',
  border: '1px solid var(--e-color-border-strong)',
  boxSizing: 'border-box',
  overflow: 'hidden',
  background: color.value
    ? color.value
    : 'repeating-linear-gradient(45deg, var(--e-color-surface), var(--e-color-surface) 3px, var(--e-color-border) 3px, var(--e-color-border) 5px)',
  opacity: isDisabled.value ? 0.5 : 1,
}));

const pickerStyle = {
  position: 'absolute',
  inset: '0',
  width: '100%',
  height: '100%',
  opacity: '0',
  cursor: 'pointer',
};
</script>

<template>
  <EInputWrapper :id="id" :label="label" :required="required" :error="error" :help="help" :disabled="isDisabled">
    <template #default="{ describedBy, invalid }">
      <span class="e-input-color__swatch" :style="swatchStyle">
        <input
          type="color"
          :value="pickerValue"
          :disabled="isDisabled"
          :aria-label="pickerLabel"
          :style="pickerStyle"
          @input="onPick"
          @change="onPick"
        />
      </span>
      <input
        :id="id"
        :value="text"
        type="text"
        inputmode="text"
        autocomplete="off"
        spellcheck="false"
        maxlength="7"
        translate="no"
        placeholder="#000000"
        :disabled="isDisabled"
        :aria-describedby="describedBy"
        :aria-invalid="invalid"
        v-bind="$attrs"
        @input="onTextInput"
        @blur="onTextBlur"
      />
    </template>
  </EInputWrapper>
</template>

<style lang="scss" scoped>
// Foco do seletor nativo (invisível): o anel vai na amostra.
.e-input-color__swatch:focus-within {
  outline: 2px solid var(--e-color-primary);
  outline-offset: 2px;
}
</style>
