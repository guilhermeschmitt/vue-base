<script setup>
import { computed } from 'vue';
import ECheckboxBox from './internal/ECheckboxBox.vue';
import EFieldMessage from './internal/EFieldMessage.vue';
import { useFormDisabled } from '../../composables/formDisabled';

defineOptions({ inheritAttrs: false });

/**
 * ECheckbox — checkbox avulso, com label ao lado (não usa o EInputWrapper:
 * não é um campo de texto com label dentro de uma caixa, é um quadrado +
 * label lado a lado).
 *
 * Por padrão (`binary: true`) o `v-model` é um `Boolean`. Com `binary:
 * false`, o `v-model` alterna entre `check-value`/`uncheck-value` — útil
 * quando o "true"/"false" do seu domínio não são literalmente booleanos
 * (ex.: `"Y"`/`"N"`).
 *
 * @example Binário simples
 * <ECheckbox id="aceite" v-model="form.aceite" required label="Eu aceito os Termos de Uso" />
 *
 * @example Valores customizados
 * <ECheckbox id="status" v-model="form.status" :binary="false" check-value="ATIVO" uncheck-value="INATIVO" label="Ativo" />
 */
const props = defineProps({
  /** Id do input real — usado no `aria-describedby` da mensagem de erro/ajuda. */
  id: {
    type: String,
    default: undefined,
  },

  /** Texto exibido ao lado do checkbox. */
  label: {
    type: String,
    default: '',
  },

  /** Marca o campo como obrigatório: exibe um "*" vermelho ao lado do label. */
  required: {
    type: Boolean,
    default: false,
  },

  /** Mensagem de erro — some quando `disabled` é `true`. */
  error: {
    type: String,
    default: '',
  },

  /** Mensagem de ajuda exibida embaixo, quando não há `error`. */
  help: {
    type: String,
    default: '',
  },

  /** Desabilita o campo. */
  disabled: {
    type: Boolean,
    default: false,
  },

  /** Se `true` (padrão), o `v-model` é um `Boolean`. Se `false`, alterna entre `checkValue`/`uncheckValue`. */
  binary: {
    type: Boolean,
    default: true,
  },

  /** Valor do `v-model` quando marcado — só usado com `binary: false`. */
  checkValue: {
    default: undefined,
  },

  /** Valor do `v-model` quando desmarcado — só usado com `binary: false`. */
  uncheckValue: {
    default: undefined,
  },
});

const model = defineModel();

const checked = computed(() => (props.binary ? !!model.value : model.value === props.checkValue));

const messageId = computed(() => (props.id && (props.error || props.help) ? `${props.id}-message` : undefined));

const formDisabled = useFormDisabled();
const isDisabled = computed(() => props.disabled || formDisabled.value);

function toggle() {
  if (isDisabled.value) return;

  if (props.binary) {
    model.value = !model.value;
  } else {
    model.value = checked.value ? props.uncheckValue : props.checkValue;
  }
}
</script>

<template>
  <div class="e-checkbox-field">
    <label class="e-checkbox" :class="{ 'e-checkbox--disabled': isDisabled }">
      <input
        :id="id"
        type="checkbox"
        class="e-checkbox__input"
        :checked="checked"
        :disabled="isDisabled"
        :aria-describedby="messageId"
        :aria-invalid="!!error"
        v-bind="$attrs"
        @change="toggle"
      />

      <ECheckboxBox :checked="checked" :disabled="isDisabled" />

      <span v-if="label" class="e-checkbox__label">
        {{ label }}<span v-if="required" class="e-checkbox__required" aria-hidden="true">*</span>
      </span>
    </label>

    <EFieldMessage :id="id" :error="error" :help="help" :disabled="isDisabled" />
  </div>
</template>

<style lang="scss" scoped>
.e-checkbox {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: var(--e-space-2);
  cursor: pointer;
  font-family: var(--e-font-family-base);

  &--disabled {
    cursor: not-allowed;
  }
}

.e-checkbox__input {
  position: absolute;
  top: 0;
  left: 0;
  width: 20px;
  height: 20px;
  margin: 0;
  opacity: 0;
  cursor: pointer;

  &:disabled {
    cursor: not-allowed;
  }

  &:focus-visible ~ :deep(.e-checkbox-box) {
    outline: 2px solid var(--e-color-primary-border);
    outline-offset: 2px;
  }
}

.e-checkbox__label {
  font-size: var(--e-font-size-md);
  color: var(--e-color-text);
}

.e-checkbox--disabled .e-checkbox__label {
  color: var(--e-color-text-disabled);
}

.e-checkbox__required {
  color: var(--e-color-danger);
  margin-left: 2px;
}
</style>
