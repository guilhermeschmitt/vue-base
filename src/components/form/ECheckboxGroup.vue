<script setup>
import { computed } from 'vue';
import ECheckboxBox from './internal/ECheckboxBox.vue';
import EFieldMessage from './internal/EFieldMessage.vue';
import { useFormDisabled } from '../../composables/formDisabled';

defineOptions({ inheritAttrs: false });

/**
 * ECheckboxGroup — lista de checkboxes gerada a partir de `options`, com um
 * único `v-model` (array com o valor de cada opção marcada). Não usa o
 * EInputWrapper — o "label" aqui é um título acima da lista inteira, não um
 * label de campo de texto.
 *
 * @example
 * <ECheckboxGroup
 *   id="departamentos"
 *   label="Departamentos"
 *   :options="[{ label: 'Accounting', value: 'acc' }, { label: 'Marketing', value: 'mkt' }]"
 *   v-model="form.departamentos"
 * />
 */
const props = defineProps({
  /** Id do grupo — usado no `aria-describedby` da mensagem de erro/ajuda. */
  id: {
    type: String,
    default: undefined,
  },

  /** Título exibido acima da lista de opções. */
  label: {
    type: String,
    default: '',
  },

  /** Marca o grupo como obrigatório: exibe um "*" vermelho ao lado do título. */
  required: {
    type: Boolean,
    default: false,
  },

  /** Mensagem de erro — some quando `disabled` é `true`. */
  error: {
    type: String,
    default: '',
  },

  /** Mensagem de ajuda exibida embaixo da lista, quando não há `error`. */
  help: {
    type: String,
    default: '',
  },

  /** Desabilita todas as opções do grupo. */
  disabled: {
    type: Boolean,
    default: false,
  },

  /** Lista de opções exibidas — cada item pode ser um objeto ou um valor primitivo (ver `optionLabel`/`optionValue`). */
  options: {
    type: Array,
    default: () => [],
  },

  /** Atributo da opção usado como label. Se `null`, usa a própria opção como label. */
  optionLabel: {
    type: String,
    default: 'label',
  },

  /** Atributo da opção usado como valor (o que entra no array do `v-model`). Se `null`, usa a própria opção como valor. */
  optionValue: {
    type: String,
    default: 'value',
  },

  /** Exibe as opções lado a lado. Se `false`, exibe uma abaixo da outra. */
  horizontal: {
    type: Boolean,
    default: true,
  },
});

const model = defineModel({
  type: Array,
  default: () => [],
});

function getOptionLabel(option) {
  return props.optionLabel === null ? option : option?.[props.optionLabel];
}

function getOptionValue(option) {
  return props.optionValue === null ? option : option?.[props.optionValue];
}

function isChecked(option) {
  return Array.isArray(model.value) && model.value.includes(getOptionValue(option));
}

const formDisabled = useFormDisabled();
const isDisabled = computed(() => props.disabled || formDisabled.value);

function toggle(option) {
  if (isDisabled.value) return;

  const value = getOptionValue(option);
  const current = Array.isArray(model.value) ? [...model.value] : [];
  const index = current.indexOf(value);

  if (index === -1) current.push(value);
  else current.splice(index, 1);

  model.value = current;
}

const messageId = computed(() => (props.id && (props.error || props.help) ? `${props.id}-message` : undefined));
</script>

<template>
  <div class="e-checkbox-group">
    <div v-if="label" class="e-checkbox-group__label">
      {{ label }}<span v-if="required" class="e-checkbox-group__required" aria-hidden="true">*</span>
    </div>

    <div
      class="e-checkbox-group__options"
      :class="{ 'e-checkbox-group__options--vertical': !horizontal }"
      role="group"
      :aria-describedby="messageId"
    >
      <label
        v-for="(option, index) in options"
        :key="index"
        class="e-checkbox-group__item"
        :class="{ 'e-checkbox-group__item--disabled': isDisabled }"
      >
        <input
          type="checkbox"
          class="e-checkbox-group__input"
          :checked="isChecked(option)"
          :disabled="isDisabled"
          v-bind="$attrs"
          @change="toggle(option)"
        />

        <ECheckboxBox :checked="isChecked(option)" :disabled="isDisabled" />

        <span class="e-checkbox-group__item-label">{{ getOptionLabel(option) }}</span>
      </label>
    </div>

    <EFieldMessage :id="id" :error="error" :help="help" :disabled="isDisabled" />
  </div>
</template>

<style lang="scss" scoped>
.e-checkbox-group__label {
  margin-bottom: var(--e-space-2);
  font-family: var(--e-font-family-base);
  font-size: var(--e-font-size-sm);
  font-weight: var(--e-font-weight-medium);
  color: var(--e-color-text);
}

.e-checkbox-group__required {
  color: var(--e-color-danger);
  margin-left: 2px;
}

.e-checkbox-group__options {
  display: flex;
  flex-wrap: wrap;
  gap: var(--e-space-4);

  &--vertical {
    flex-direction: column;
    gap: var(--e-space-2);
  }
}

.e-checkbox-group__item {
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

.e-checkbox-group__input {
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

.e-checkbox-group__item-label {
  font-size: var(--e-font-size-md);
  color: var(--e-color-text);
}

.e-checkbox-group__item--disabled .e-checkbox-group__item-label {
  color: var(--e-color-text-disabled);
}
</style>
