<script setup>
import { computed, nextTick, onMounted, ref, watch } from 'vue';
import EInputWrapper from './EInputWrapper.vue';
import EIcon from '../icon/EIcon.vue';

defineOptions({ inheritAttrs: false });

/**
 * EInputNumber — campo numérico com formatação ao vivo (agrupamento de
 * milhar, casas decimais, moeda) enquanto o usuário digita.
 *
 * O valor é controlado via `v-model`. Por padrão (`format: true`) o
 * `v-model` recebe sempre um `Number` (ou `null`, se vazio) — com
 * `format: false`, recebe a string exatamente como exibida no input
 * (com separadores/prefixo/sufixo).
 *
 * Locale fixo em `pt-BR` (separador de milhar `.`, decimal `,`) — não é
 * configurável hoje.
 *
 * @example Decimal simples
 * <EInputNumber id="quantidade" label="Quantidade" v-model="form.quantidade" />
 *
 * @example Moeda, com botões de incremento/decremento
 * <EInputNumber
 *   id="valor"
 *   label="Valor"
 *   mode="currency"
 *   currency="BRL"
 *   :min-fraction-digits="2"
 *   :max-fraction-digits="2"
 *   show-buttons
 *   v-model="form.valor"
 * />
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

  /** Agrupa os milhares (ex.: "123.456.789"). Se `false`, exibe "123456789". */
  useGrouping: {
    type: Boolean,
    default: true,
  },

  /** Quantidade mínima de casas decimais exibidas. */
  minFractionDigits: {
    type: Number,
    default: 0,
  },

  /** Quantidade máxima de casas decimais exibidas. */
  maxFractionDigits: {
    type: Number,
    default: 0,
  },

  /** Valor mínimo aceito (aplicado ao sair do campo ou usar os botões). */
  min: {
    type: Number,
    default: undefined,
  },

  /** Valor máximo aceito (aplicado ao sair do campo ou usar os botões). */
  max: {
    type: Number,
    default: undefined,
  },

  /**
   * Formato de exibição do número.
   * @values 'decimal' | 'currency'
   */
  mode: {
    type: String,
    default: 'decimal',
    validator: (value) => ['decimal', 'currency'].includes(value),
  },

  /**
   * Moeda usada quando `mode` é `"currency"`.
   * @values 'BRL' | 'USD' | 'EUR'
   */
  currency: {
    type: String,
    default: 'BRL',
    validator: (value) => ['BRL', 'USD', 'EUR'].includes(value),
  },

  /** Texto exibido antes do número. */
  prefix: {
    type: String,
    default: '',
  },

  /** Texto exibido depois do número. */
  suffix: {
    type: String,
    default: '',
  },

  /** Exibe os botões de incremento/decremento ao lado do campo. */
  showButtons: {
    type: Boolean,
    default: false,
  },

  /**
   * Se `true` (padrão), o `v-model` recebe só o número (`Number`/`null`).
   * Se `false`, recebe a string formatada exibida no input.
   */
  format: {
    type: Boolean,
    default: true,
  },
});

const model = defineModel();

const inputRef = ref(null);

const formatter = computed(() => new Intl.NumberFormat('pt-BR', {
  style: props.mode === 'currency' ? 'currency' : 'decimal',
  currency: props.mode === 'currency' ? props.currency : undefined,
  useGrouping: props.useGrouping,
  minimumFractionDigits: props.minFractionDigits,
  maximumFractionDigits: Math.max(props.maxFractionDigits, props.minFractionDigits),
}));

function formatNumber(value) {
  if (value === null || value === undefined || Number.isNaN(value)) return '';
  return `${props.prefix}${formatter.value.format(value)}${props.suffix}`;
}

function parseNumber(raw) {
  if (raw === null || raw === undefined || raw === '') return null;

  const str = String(raw);
  const isNegative = /-/.test(str);

  // mantém só dígitos e a primeira vírgula (decimal) — descarta prefixo,
  // sufixo, símbolo de moeda, espaços e separadores de milhar de uma vez
  const digitsAndComma = str.replace(/[^0-9,]/g, '');
  const [intPart, ...rest] = digitsAndComma.split(',');
  const decimalPart = rest.join('');

  let normalized = intPart || '0';
  if (rest.length > 0) {
    normalized += `.${decimalPart}`;
  }

  const value = parseFloat(normalized);
  if (Number.isNaN(value)) return null;

  return isNegative ? -Math.abs(value) : value;
}

function clamp(value) {
  if (value === null) return value;

  let result = value;
  if (props.min !== undefined && result < props.min) result = props.min;
  if (props.max !== undefined && result > props.max) result = props.max;
  return result;
}

function currentNumericValue() {
  if (props.format) {
    return typeof model.value === 'number' ? model.value : null;
  }
  return parseNumber(model.value);
}

function syncDisplayFromModel() {
  if (!inputRef.value) return;
  inputRef.value.value = formatNumber(currentNumericValue());
}

watch(() => model.value, () => {
  // não resincroniza enquanto o usuário está digitando, senão o próprio
  // reformat da digitação seria sobrescrito por esse watch
  if (document.activeElement !== inputRef.value) {
    syncDisplayFromModel();
  }
});

onMounted(syncDisplayFromModel);

function countDigitsBefore(str, pos) {
  return str.slice(0, pos).replace(/[^0-9]/g, '').length;
}

function positionForDigitCount(str, digitCount) {
  if (digitCount <= 0) return 0;

  let seen = 0;
  for (let i = 0; i < str.length; i++) {
    if (/[0-9]/.test(str[i])) {
      seen++;
      if (seen === digitCount) return i + 1;
    }
  }
  return str.length;
}

function onInput(event) {
  const el = event.target;
  const cursorPos = el.selectionStart ?? el.value.length;
  const rawValue = el.value;

  const digitsBeforeCursor = countDigitsBefore(rawValue, cursorPos);
  const numericValue = parseNumber(rawValue);
  const displayValue = formatNumber(numericValue);

  el.value = displayValue;

  const newCursorPos = positionForDigitCount(displayValue, digitsBeforeCursor);
  nextTick(() => {
    if (document.activeElement === el) {
      el.setSelectionRange(newCursorPos, newCursorPos);
    }
  });

  model.value = props.format ? numericValue : displayValue;
}

function onBlur() {
  if (!inputRef.value) return;

  const numericValue = clamp(parseNumber(inputRef.value.value));
  inputRef.value.value = formatNumber(numericValue);
  model.value = props.format ? numericValue : formatNumber(numericValue);
}

function step(direction) {
  if (props.disabled) return;

  const current = clamp(currentNumericValue()) ?? 0;
  const next = clamp(current + direction);

  if (inputRef.value) inputRef.value.value = formatNumber(next);
  model.value = props.format ? next : formatNumber(next);
}
</script>

<template>
  <EInputWrapper :id="id" :label="label" :required="required" :error="error" :help="help" :disabled="disabled">
    <template #default="{ describedBy, invalid }">
      <input
        :id="id"
        ref="inputRef"
        type="text"
        inputmode="decimal"
        :disabled="disabled"
        :aria-describedby="describedBy"
        :aria-invalid="invalid"
        style="flex: 1 1 auto; min-width: 0;"
        v-bind="$attrs"
        @input="onInput"
        @blur="onBlur"
      />

      <div v-if="showButtons" class="e-input-number__buttons">
        <button
          type="button"
          class="e-input-number__button"
          tabindex="-1"
          :disabled="disabled"
          aria-label="Incrementar"
          @click="step(1)"
        >
          <EIcon icon="keyboard_arrow_up" size="small" />
        </button>
        <button
          type="button"
          class="e-input-number__button"
          tabindex="-1"
          :disabled="disabled"
          aria-label="Decrementar"
          @click="step(-1)"
        >
          <EIcon icon="keyboard_arrow_down" size="small" />
        </button>
      </div>
    </template>
  </EInputWrapper>
</template>

<style lang="scss" scoped>
.e-input-number__buttons {
  display: flex;
  flex-direction: column;
  flex: 0 0 auto;
  margin: calc(var(--e-space-1) * -1) calc(var(--e-space-1) * -1) calc(var(--e-space-1) * -1) 0;
}

.e-input-number__button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: none;
  background: transparent;
  color: var(--e-color-text-secondary);
  cursor: pointer;
  line-height: 0;
  padding: 1px var(--e-space-1);

  &:hover:not(:disabled) {
    color: var(--e-color-text);
  }

  &:disabled {
    cursor: not-allowed;
    opacity: 0.5;
  }

  &:focus-visible {
    outline: 2px solid var(--e-color-primary-border);
    outline-offset: -2px;
    border-radius: var(--e-radius-sm);
  }
}
</style>
