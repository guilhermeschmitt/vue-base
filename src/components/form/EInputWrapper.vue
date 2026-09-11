<script setup>
import { computed } from 'vue';
import EIcon from '../icon/EIcon.vue';

/**
 * EInputWrapper — moldura visual compartilhada por todos os inputs de
 * "texto" da lib (EInputText, EInputNumber, EInputDate, EInputMask,
 * EInputPassword, ESelect, EMultiSelect, EAutoComplete, ...).
 *
 * Não é usado diretamente pela app consumidora — cada input concreto o usa
 * internamente, passando o `<input>`/`<select>` (sem borda própria) pelo
 * slot padrão. O wrapper é quem desenha a caixa com borda (label + campo
 * dentro dela) e reage a `error`/`disabled`, então a borda muda de cor
 * junto com o resto do componente automaticamente.
 *
 * O slot expõe `describedBy` e `invalid` — o input concreto deve repassar
 * isso para o elemento real (`:aria-describedby="describedBy"` e
 * `:aria-invalid="invalid"`), já que o wrapper não tem como aplicar
 * atributos diretamente em conteúdo passado por slot. Da mesma forma,
 * `disabled` aqui só cuida do visual da caixa — o input concreto precisa
 * receber `disabled` também e aplicar o atributo nativo no seu próprio
 * elemento.
 *
 * @example Como um input concreto (ex.: EInputText) deve consumi-lo
 * <EInputWrapper :id="id" :label="label" :required="required" :error="error" :help="help" :disabled="disabled">
 *   <template #default="{ describedBy, invalid }">
 *     <input
 *       :id="id"
 *       type="text"
 *       :disabled="disabled"
 *       :aria-describedby="describedBy"
 *       :aria-invalid="invalid"
 *       v-bind="$attrs"
 *     />
 *   </template>
 * </EInputWrapper>
 */
const props = defineProps({
  /** Id do campo — usado para associar o `<label>` (`for`) ao input real e gerar o id da mensagem de ajuda/erro. */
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

  /**
   * Mensagem de erro. Quando preenchida, o label e a borda da caixa ficam
   * vermelhos e a mensagem aparece embaixo do input (substituindo o `help`,
   * se houver). Ignorada quando `disabled` é `true`.
   */
  error: {
    type: String,
    default: '',
  },

  /** Mensagem de ajuda exibida embaixo do input quando não há `error`. */
  help: {
    type: String,
    default: '',
  },

  /** Desabilita visualmente a caixa (fundo/borda/texto neutros) e oculta o `error`, se houver. */
  disabled: {
    type: Boolean,
    default: false,
  },

  /** Mostra um spinner dentro da caixa (mesmo ícone/estilo do ECard) — pra um campo sendo preenchido por uma busca assíncrona (ex.: EAddress buscando o CEP). Não desabilita nada sozinho; o input concreto ainda precisa receber `disabled` se quiser bloquear a edição durante o carregamento. */
  loading: {
    type: Boolean,
    default: false,
  },
});

const showError = computed(() => !!props.error && !props.disabled);
const showHelp = computed(() => !showError.value && !!props.help);
const messageId = computed(() => (props.id && (showError.value || showHelp.value) ? `${props.id}-message` : undefined));
</script>

<template>
  <div
    class="e-input-wrapper"
    :class="{
      'e-input-wrapper--error': showError,
      'e-input-wrapper--disabled': disabled,
    }"
  >
    <div class="e-input-wrapper__box">
      <label v-if="label" :for="id" class="e-input-wrapper__label">
        {{ label }}<span v-if="required" class="e-input-wrapper__required" aria-hidden="true">*</span>
      </label>

      <div class="e-input-wrapper__control">
        <slot :described-by="messageId" :invalid="showError" />
        <EIcon v-if="loading" icon="progress_activity" size="small" class="e-input-wrapper__loading-icon" />
      </div>
    </div>

    <p v-if="showError" :id="messageId" class="e-input-wrapper__message e-input-wrapper__message--error">
      {{ error }}
    </p>
    <p v-else-if="showHelp" :id="messageId" class="e-input-wrapper__message e-input-wrapper__message--help">
      {{ help }}
    </p>
  </div>
</template>

<style lang="scss" scoped>
.e-input-wrapper {
  display: flex;
  flex-direction: column;
  gap: var(--e-space-1);
  font-family: var(--e-font-family-base);
}

.e-input-wrapper__box {
  display: flex;
  flex-direction: column;
  gap: var(--e-space-1);
  padding: var(--e-space-2) var(--e-space-3);
  border: 1px solid var(--e-color-border);
  border-radius: var(--e-radius-md);
  background: var(--e-color-surface);
  transition:
    border-color var(--e-transition-fast),
    box-shadow var(--e-transition-fast);

  &:focus-within {
    border-color: var(--e-color-primary);
    box-shadow: 0 0 0 3px var(--e-color-primary-subtle);
  }
}

.e-input-wrapper__label {
  font-size: var(--e-font-size-xs);
  font-weight: var(--e-font-weight-medium);
  color: var(--e-color-text-secondary);
  line-height: var(--e-line-height-tight);
}

.e-input-wrapper__required {
  color: var(--e-color-danger);
  margin-left: 2px;
}

.e-input-wrapper__control {
  display: flex;
  align-items: center;
  gap: var(--e-space-2);

  :deep(input),
  :deep(select),
  :deep(textarea) {
    all: unset;
    display: block;
    width: 100%;
    min-width: 0;
    flex: 1 1 auto;
    box-sizing: border-box;
    font: inherit;
    color: inherit;
  }

  :deep(input::placeholder),
  :deep(textarea::placeholder) {
    color: var(--e-color-text-disabled);
  }
}

.e-input-wrapper__loading-icon {
  flex: 0 0 auto;
  color: var(--e-color-text-secondary);
  animation: e-input-wrapper-spin 0.8s linear infinite;
}

@keyframes e-input-wrapper-spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

.e-input-wrapper__message {
  margin: 0;
  font-size: var(--e-font-size-xs);
  line-height: var(--e-line-height-normal);
}

.e-input-wrapper__message--help {
  color: var(--e-color-text-secondary);
}

.e-input-wrapper__message--error {
  color: var(--e-color-danger);
}

// ---- estado de erro ----
.e-input-wrapper--error {
  .e-input-wrapper__box {
    border-color: var(--e-color-danger);

    &:focus-within {
      box-shadow: 0 0 0 3px var(--e-color-danger-subtle);
    }
  }

  .e-input-wrapper__label {
    color: var(--e-color-danger);
  }
}

// ---- estado desabilitado ----
.e-input-wrapper--disabled {
  .e-input-wrapper__box {
    background: var(--e-color-surface-hover);
    border-color: var(--e-color-border);
    cursor: not-allowed;
  }

  .e-input-wrapper__label {
    color: var(--e-color-text-disabled);
  }

  .e-input-wrapper__control {
    color: var(--e-color-text-disabled);
    pointer-events: none;
  }
}
</style>
