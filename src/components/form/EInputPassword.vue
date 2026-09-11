<script setup>
import { computed } from 'vue';
import EInputWrapper from './EInputWrapper.vue';
import EIcon from '../icon/EIcon.vue';
import { useFormDisabled } from '../../composables/formDisabled';

defineOptions({ inheritAttrs: false });

/**
 * EInputPassword — campo de senha, com botão opcional para revelar o valor.
 *
 * O valor é controlado via `v-model`. A visibilidade da senha também é um
 * model independente (`v-model:show`) — se você não passar `v-model:show`,
 * o componente controla isso sozinho a partir do clique no ícone de olho.
 *
 * Use o slot `#extra` para conteúdo livre embaixo do campo (lista de
 * requisitos de senha, barra de força, etc.) — o componente não calcula
 * força/requisitos, só te dá o espaço pra colocar o que quiser ali.
 *
 * @example
 * <EInputPassword id="password" label="Senha" required v-model="form.password" :error="errors?.password">
 *   <template #extra>
 *     <PasswordRequirements :value="form.password" />
 *   </template>
 * </EInputPassword>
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

  /** Exibe o botão de olho que alterna a visibilidade da senha. */
  showToggle: {
    type: Boolean,
    default: true,
  },
});

/** Controla se a senha está visível como texto puro. Aceita `v-model:show`. */
const show = defineModel('show', {
  type: Boolean,
  default: false,
});

const model = defineModel({
  type: String,
  default: '',
});

function toggleShow() {
  show.value = !show.value;
}

const formDisabled = useFormDisabled();
const isDisabled = computed(() => props.disabled || formDisabled.value);
</script>

<template>
  <EInputWrapper :id="id" :label="label" :required="required" :error="error" :help="help" :disabled="isDisabled">
    <template #default="{ describedBy, invalid }">
      <input
        :id="id"
        v-model="model"
        :type="show ? 'text' : 'password'"
        :disabled="isDisabled"
        :aria-describedby="describedBy"
        :aria-invalid="invalid"
        style="flex: 1 1 auto; min-width: 0;"
        v-bind="$attrs"
      />

      <button
        v-if="showToggle"
        type="button"
        class="e-input-password__toggle"
        :disabled="isDisabled"
        :aria-label="show ? 'Ocultar senha' : 'Mostrar senha'"
        :aria-pressed="show"
        @click="toggleShow"
      >
        <EIcon :icon="show ? 'visibility_off' : 'visibility'" size="small" />
      </button>
    </template>
  </EInputWrapper>

  <div v-if="$slots.extra" class="e-input-password__extra">
    <slot name="extra" />
  </div>
</template>

<style lang="scss" scoped>
.e-input-password__toggle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;
  padding: 0;
  border: none;
  background: transparent;
  color: var(--e-color-text-secondary);
  cursor: pointer;

  &:disabled {
    cursor: not-allowed;
  }

  &:focus-visible {
    outline: 2px solid var(--e-color-primary-border);
    outline-offset: 2px;
    border-radius: var(--e-radius-sm);
  }
}

.e-input-password__extra {
  margin-top: var(--e-space-2);
}
</style>
