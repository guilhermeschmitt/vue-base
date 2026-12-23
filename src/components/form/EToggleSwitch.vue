<script setup>
import { computed } from 'vue';
import { useFormDisabled } from '../../composables/formDisabled';

defineOptions({ inheritAttrs: false });

/**
 * EToggleSwitch — interruptor liga/desliga. Não usa o EInputWrapper (não é
 * um campo de texto com label dentro de uma caixa, é uma trilha/pino com
 * label ao lado).
 *
 * Por padrão (`binary: true`) o `v-model` é um `Boolean`. Com `binary:
 * false`, o `v-model` alterna entre `check-value`/`uncheck-value`.
 *
 * Por padrão o `label` fica de um lado só, à direita. Se `check-label` e/ou
 * `uncheck-label` forem passados, o layout muda pra um label de cada lado
 * do interruptor (`uncheck-label` à esquerda, `check-label` à direita) e o
 * `label` simples é ignorado.
 *
 * @example Label único
 * <EToggleSwitch id="modo-aviao" v-model="form.modoAviao" label="Airplane Mode" />
 *
 * @example Label dos dois lados
 * <EToggleSwitch id="notificacoes" v-model="form.notificacoes" uncheck-label="Off" check-label="On" />
 *
 * @example Valores customizados
 * <EToggleSwitch id="status" v-model="form.status" :binary="false" check-value="ATIVO" uncheck-value="INATIVO" label="Ativo" />
 *
 * @example Parcial (um grupo em que só parte está ligada): o pino fica no meio e o clique liga
 * <EToggleSwitch id="grupo" :model-value="all" :indeterminate="some && !all" @update:model-value="setAll" />
 */
const props = defineProps({
  /** Id do input real. */
  id: {
    type: String,
    default: undefined,
  },

  /** Texto exibido à direita do interruptor. Ignorado se `check-label`/`uncheck-label` forem usados. */
  label: {
    type: String,
    default: '',
  },

  /** Se `true` (padrão), o `v-model` é um `Boolean`. Se `false`, alterna entre `checkValue`/`uncheckValue`. */
  binary: {
    type: Boolean,
    default: true,
  },

  /** Valor do `v-model` quando ligado — só usado com `binary: false`. */
  checkValue: {
    default: undefined,
  },

  /** Valor do `v-model` quando desligado — só usado com `binary: false`. */
  uncheckValue: {
    default: undefined,
  },

  /**
   * Estado intermediário, para um interruptor que resume vários: o pino fica no meio e o clique liga (`true` /
   * `checkValue`), seja qual for o `v-model`.
   */
  indeterminate: {
    type: Boolean,
    default: false,
  },

  /** Desabilita o campo. */
  disabled: {
    type: Boolean,
    default: false,
  },

  /** Label exibido à direita do interruptor, quando ligado (usado junto com `uncheck-label`). */
  checkLabel: {
    type: String,
    default: '',
  },

  /** Label exibido à esquerda do interruptor (usado junto com `check-label`). */
  uncheckLabel: {
    type: String,
    default: '',
  },
});

const model = defineModel();

const checked = computed(
  () => !props.indeterminate && (props.binary ? !!model.value : model.value === props.checkValue),
);

const hasSideLabels = computed(() => !!props.checkLabel || !!props.uncheckLabel);

const formDisabled = useFormDisabled();
const isDisabled = computed(() => props.disabled || formDisabled.value);

function toggle() {
  if (isDisabled.value) return;

  if (props.indeterminate) {
    model.value = props.binary ? true : props.checkValue;
  } else if (props.binary) {
    model.value = !model.value;
  } else {
    model.value = checked.value ? props.uncheckValue : props.checkValue;
  }
}
</script>

<template>
  <label class="e-toggle" :class="{ 'e-toggle--disabled': isDisabled }">
    <span v-if="hasSideLabels" class="e-toggle__side-label" :class="{ 'e-toggle__side-label--active': !checked }">{{
      uncheckLabel
    }}</span>

    <input
      :id="id"
      type="checkbox"
      role="switch"
      class="e-toggle__input"
      :checked="checked"
      :disabled="isDisabled"
      :aria-checked="indeterminate ? 'mixed' : checked"
      v-bind="$attrs"
      @change="toggle"
    />

    <span
      class="e-toggle__track"
      :class="{ 'e-toggle__track--checked': checked, 'e-toggle__track--indeterminate': indeterminate }"
    >
      <span class="e-toggle__thumb" />
    </span>

    <span v-if="hasSideLabels" class="e-toggle__side-label" :class="{ 'e-toggle__side-label--active': checked }">{{
      checkLabel
    }}</span>

    <span v-else-if="label" class="e-toggle__label">{{ label }}</span>
  </label>
</template>

<style lang="scss" scoped>
.e-toggle {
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

.e-toggle__input {
  position: absolute;
  top: 0;
  left: 0;
  width: 40px;
  height: 22px;
  margin: 0;
  opacity: 0;
  cursor: pointer;

  &:disabled {
    cursor: not-allowed;
  }

  &:focus-visible ~ .e-toggle__track {
    outline: 2px solid var(--e-color-primary-border);
    outline-offset: 2px;
  }
}

.e-toggle__track {
  position: relative;
  flex: 0 0 auto;
  width: 40px;
  height: 22px;
  border-radius: var(--e-radius-full);
  background: var(--e-color-border-strong);
  transition: background var(--e-transition-fast);
}

.e-toggle__track--checked {
  background: var(--e-color-primary);
}

.e-toggle__thumb {
  position: absolute;
  top: 2px;
  left: 2px;
  width: 18px;
  height: 18px;
  border-radius: var(--e-radius-full);
  background: var(--e-color-surface);
  box-shadow: var(--e-shadow-sm);
  transition: transform var(--e-transition-fast);
}

.e-toggle__track--checked .e-toggle__thumb {
  transform: translateX(18px);
}

.e-toggle__track--indeterminate {
  background: var(--e-color-primary-border);
}

.e-toggle__track--indeterminate .e-toggle__thumb {
  transform: translateX(9px);
}

.e-toggle--disabled .e-toggle__track {
  background: var(--e-color-surface-hover);
}

.e-toggle--disabled .e-toggle__track--checked,
.e-toggle--disabled .e-toggle__track--indeterminate {
  background: var(--e-color-border-strong);
}

.e-toggle__label {
  font-size: var(--e-font-size-md);
  color: var(--e-color-text);
}

.e-toggle__side-label {
  font-size: var(--e-font-size-sm);
  color: var(--e-color-text-secondary);
  transition:
    color var(--e-transition-fast),
    font-weight var(--e-transition-fast);
}

.e-toggle__side-label--active {
  color: var(--e-color-text);
  font-weight: var(--e-font-weight-medium);
}

.e-toggle--disabled .e-toggle__label,
.e-toggle--disabled .e-toggle__side-label {
  color: var(--e-color-text-disabled);
}
</style>
