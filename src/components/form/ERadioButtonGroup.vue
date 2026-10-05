<script setup>
import { computed, useId } from 'vue';
import EFieldMessage from './internal/EFieldMessage.vue';
import { useFormDisabled } from '../../composables/formDisabled';

defineOptions({ inheritAttrs: false });

/**
 * ERadioButtonGroup — lista de radio buttons (mutuamente exclusivos) gerada
 * a partir de `options`, com um único `v-model` (o valor da opção
 * selecionada). Não usa o EInputWrapper — o "label" aqui é um título acima
 * da lista inteira, não um label de campo de texto.
 *
 * Não existe um `ERadioButton` avulso — radio button só faz sentido dentro
 * de um grupo mutuamente exclusivo, então esse é o único jeito de usá-lo.
 *
 * @example
 * <ERadioButtonGroup
 *   id="plano"
 *   label="Plano"
 *   :options="[{ label: 'Mensal', value: 'monthly' }, { label: 'Anual', value: 'yearly' }]"
 *   v-model="form.plano"
 * />
 */
const props = defineProps({
  /** Id do grupo — usado no `aria-describedby` da mensagem de erro/ajuda e como base do `name` nativo dos radios. */
  id: {
    type: String,
    default: undefined,
  },

  /** Título exibido acima da lista de opções. */
  label: {
    type: String,
    default: '',
  },

  /**
   * Id de um elemento de fora que nomeia o grupo (`aria-labelledby`) — pra quando o título não é o `label`
   * daqui (ex.: a pergunta fica num parágrafo ao lado das opções). Sem ele, o nome é o próprio `label`.
   */
  labelledby: {
    type: String,
    default: undefined,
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

  /** Atributo da opção usado como valor (o que o `v-model` recebe ao selecionar). Se `null`, usa a própria opção como valor. */
  optionValue: {
    type: String,
    default: 'value',
  },

  /** Exibe as opções lado a lado. Se `false`, exibe uma abaixo da outra. */
  horizontal: {
    type: Boolean,
    default: true,
  },

  /**
   * Aparência de controle segmentado (botões colados, o marcado preenchido), pra trocar uma visualização — ex. o
   * período de um dashboard. Continua sendo um grupo de radios nativos (setas trocam a opção). Sempre horizontal.
   */
  segmented: {
    type: Boolean,
    default: false,
  },

  /** Com `segmented`: ocupa a largura toda, as opções dividindo o espaço igualmente (ex. o tipo num formulário). */
  block: {
    type: Boolean,
    default: false,
  },

  /** Nome acessível do grupo quando não há `label` visível nem `labelledby` (ex. o tipo no topo de um modal). */
  ariaLabel: {
    type: String,
    default: undefined,
  },
});

const model = defineModel();

const generatedId = useId();
const groupName = computed(() => props.id || generatedId);
const labelId = computed(() => `${groupName.value}-label`);

function getOptionLabel(option) {
  return props.optionLabel === null ? option : option?.[props.optionLabel];
}

function getOptionValue(option) {
  return props.optionValue === null ? option : option?.[props.optionValue];
}

function isChecked(option) {
  return model.value === getOptionValue(option);
}

const formDisabled = useFormDisabled();
const isDisabled = computed(() => props.disabled || formDisabled.value);

function select(option) {
  if (isDisabled.value) return;
  model.value = getOptionValue(option);
}

const messageId = computed(() => (props.id && (props.error || props.help) ? `${props.id}-message` : undefined));
</script>

<template>
  <div class="e-radio-group">
    <div v-if="label" :id="labelId" class="e-radio-group__label">
      {{ label }}<span v-if="required" class="e-radio-group__required" aria-hidden="true">*</span>
    </div>

    <div
      class="e-radio-group__options"
      :class="{
        'e-radio-group__options--vertical': !horizontal && !segmented,
        'e-radio-group__options--segmented': segmented,
        'e-radio-group__options--block': segmented && block,
      }"
      role="radiogroup"
      :aria-labelledby="labelledby || (label ? labelId : undefined)"
      :aria-label="labelledby || label ? undefined : ariaLabel"
      :aria-describedby="messageId"
    >
      <label
        v-for="(option, index) in options"
        :key="index"
        class="e-radio-group__item"
        :class="{ 'e-radio-group__item--disabled': isDisabled, 'e-radio-group__item--checked': isChecked(option) }"
      >
        <input
          type="radio"
          class="e-radio-group__input"
          :name="groupName"
          :checked="isChecked(option)"
          :disabled="isDisabled"
          v-bind="$attrs"
          @change="select(option)"
        />

        <span
          v-if="!segmented"
          class="e-radio-box"
          :class="{ 'e-radio-box--checked': isChecked(option), 'e-radio-box--disabled': isDisabled }"
        >
          <span v-if="isChecked(option)" class="e-radio-box__dot" />
        </span>

        <span class="e-radio-group__item-label">{{ getOptionLabel(option) }}</span>
      </label>
    </div>

    <EFieldMessage :id="id" :error="error" :help="help" :disabled="isDisabled" />
  </div>
</template>

<style lang="scss" scoped>
.e-radio-group__label {
  margin-bottom: var(--e-space-2);
  font-family: var(--e-font-family-base);
  font-size: var(--e-font-size-sm);
  font-weight: var(--e-font-weight-medium);
  color: var(--e-color-text);
}

.e-radio-group__required {
  color: var(--e-color-danger);
  margin-left: 2px;
}

.e-radio-group__options {
  display: flex;
  flex-wrap: wrap;
  gap: var(--e-space-4);

  &--vertical {
    flex-direction: column;
    gap: var(--e-space-2);
  }
}

.e-radio-group__item {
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

.e-radio-group__input {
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

  &:focus-visible ~ .e-radio-box {
    outline: 2px solid var(--e-color-primary-border);
    outline-offset: 2px;
  }
}

.e-radio-group__item-label {
  font-size: var(--e-font-size-md);
  color: var(--e-color-text);
}

.e-radio-group__item--disabled .e-radio-group__item-label {
  color: var(--e-color-text-disabled);
}

.e-radio-box {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;
  width: 20px;
  height: 20px;
  border: 1px solid var(--e-color-border);
  border-radius: var(--e-radius-full);
  background: var(--e-color-surface);
  transition: border-color var(--e-transition-fast);
}

.e-radio-box--checked {
  border-color: var(--e-color-primary);
}

.e-radio-box__dot {
  width: 10px;
  height: 10px;
  border-radius: var(--e-radius-full);
  background: var(--e-color-primary);
}

.e-radio-box--disabled {
  background: var(--e-color-surface-hover);
}

// Segmentado: o radio nativo cobre o botão inteiro (clique e foco em qualquer ponto), o anel de foco vai no rótulo.
.e-radio-group__options--segmented {
  display: inline-flex;
  flex-wrap: nowrap;
  gap: 2px;
  max-width: 100%;
  padding: 3px;
  overflow-x: auto;
  border: 1px solid var(--e-color-border);
  border-radius: var(--e-radius-md);
  background: var(--e-color-surface-hover);

  .e-radio-group__item {
    flex: 0 0 auto;
  }

  .e-radio-group__input {
    width: 100%;
    height: 100%;
  }

  .e-radio-group__item-label {
    display: inline-block;
    padding: var(--e-space-1) var(--e-space-3);
    border-radius: var(--e-radius-sm);
    font-size: var(--e-font-size-sm);
    font-weight: var(--e-font-weight-medium);
    color: var(--e-color-text-secondary);
    white-space: nowrap;
    transition:
      background var(--e-transition-fast),
      color var(--e-transition-fast);
  }

  .e-radio-group__item:hover .e-radio-group__item-label {
    color: var(--e-color-text);
  }

  .e-radio-group__item--checked .e-radio-group__item-label {
    background: var(--e-color-surface);
    color: var(--e-color-text);
    box-shadow: var(--e-shadow-sm);
  }

  .e-radio-group__input:focus-visible ~ .e-radio-group__item-label {
    outline: 2px solid var(--e-color-primary-border);
    outline-offset: 1px;
  }
}

.e-radio-group__options--block {
  display: flex;
  width: 100%;

  .e-radio-group__item {
    flex: 1 1 0;
    min-width: 0;
  }

  .e-radio-group__item-label {
    display: block;
    text-align: center;
  }
}
</style>
