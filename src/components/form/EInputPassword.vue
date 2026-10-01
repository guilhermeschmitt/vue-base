<script setup>
import { computed, ref } from 'vue';
import EInputWrapper from './EInputWrapper.vue';
import EIcon from '../icon/EIcon.vue';
import EPasswordStrength from './internal/EPasswordStrength.vue';
import { useFormDisabled } from '../../composables/formDisabled';

defineOptions({ inheritAttrs: false });

/**
 * EInputPassword — campo de senha, com botão opcional para revelar o valor.
 *
 * O valor é controlado via `v-model`. A visibilidade da senha também é um
 * model independente (`v-model:show`) — se você não passar `v-model:show`,
 * o componente controla isso sozinho a partir do clique no ícone de olho.
 *
 * Força da senha pronta: `strength` mostra no popover o card da lib (rótulo,
 * barra e as regras do `yup.string().password()`, de `utils/passwordRules.js`).
 * Pra algo próprio, dois slots livres — aí o componente não calcula nada, só
 * cede o espaço:
 * - `#extra` — conteúdo livre **fixo**, sempre visível, embutido no fluxo
 *   normal logo abaixo do campo (empurra o que vem depois pra baixo).
 * - `#popover` — conteúdo livre num **popover flutuante** (tem prioridade
 *   sobre o card do `strength`), posicionado por
 *   cima do que vem depois (não empurra layout). Abre sozinho ao focar o
 *   campo (ou o botão de olho) e fecha ao sair de todo o componente (clique
 *   fora ou Tab pra outro campo) — não precisa controlar isso de fora.
 *
 * @example Conteúdo fixo abaixo do campo
 * <EInputPassword id="password" label="Senha" required v-model="form.password" :error="errors?.password">
 *   <template #extra>
 *     <PasswordRequirements :value="form.password" />
 *   </template>
 * </EInputPassword>
 *
 * @example Força da senha da lib (popover)
 * <EInputPassword id="password" label="Senha" strength v-model="form.password" :error="errors?.password" />
 *
 * @example Popover flutuante (abre no foco, fecha ao sair)
 * <EInputPassword id="password" label="Senha" required v-model="form.password" :error="errors?.password">
 *   <template #popover>
 *     <PasswordStrengthCard :value="form.password" />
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

  /**
   * Mostra no popover (ao focar) a força da senha: as regras do `yup.string().password()`, cada uma marcada.
   * Um slot `#popover` substitui o card.
   */
  strength: {
    type: Boolean,
    default: false,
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

const rootRef = ref(null);
const popoverOpen = ref(false);

function openPopover() {
  if (isDisabled.value) return;
  popoverOpen.value = true;
}

// Fecha o popover só quando o foco sai do componente inteiro (não do campo
// em si) — assim clicar no botão de olho, ou em qualquer coisa dentro do
// próprio slot #popover, não fecha por engano. `relatedTarget` é o elemento
// que vai RECEBER o foco (suportado em focusout, ao contrário de blur).
function handleFocusOut(event) {
  const next = event.relatedTarget;
  if (!next || !rootRef.value?.contains(next)) {
    popoverOpen.value = false;
  }
}
</script>

<template>
  <div ref="rootRef" class="e-input-password" @focusout="handleFocusOut">
    <EInputWrapper :id="id" :label="label" :required="required" :error="error" :help="help" :disabled="isDisabled">
      <template #default="{ describedBy, invalid }">
        <input
          :id="id"
          v-model="model"
          :type="show ? 'text' : 'password'"
          autocomplete="new-password"
          spellcheck="false"
          :disabled="isDisabled"
          :aria-describedby="describedBy"
          :aria-invalid="invalid"
          style="flex: 1 1 auto; min-width: 0;"
          v-bind="$attrs"
          @focus="openPopover"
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

    <div v-if="($slots.popover || strength) && popoverOpen" class="e-input-password__popover">
      <span class="e-input-password__popover-arrow" />
      <slot name="popover">
        <EPasswordStrength :value="model" />
      </slot>
    </div>

    <div v-if="$slots.extra" class="e-input-password__extra">
      <slot name="extra" />
    </div>
  </div>
</template>

<style lang="scss" scoped>
.e-input-password {
  position: relative;
}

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

.e-input-password__popover {
  position: absolute;
  top: calc(100% + var(--e-space-3));
  left: 0;
  right: 0;
  z-index: var(--e-z-dropdown);
  background: var(--e-color-surface);
  border: 1px solid var(--e-color-border);
  border-radius: var(--e-radius-md);
  box-shadow: var(--e-shadow-lg);
  padding: var(--e-space-4);
}

.e-input-password__popover-arrow {
  position: absolute;
  top: -6px;
  left: var(--e-space-4);
  width: 12px;
  height: 12px;
  background: var(--e-color-surface);
  border-left: 1px solid var(--e-color-border);
  border-top: 1px solid var(--e-color-border);
  transform: rotate(45deg);
}

.e-input-password__extra {
  margin-top: var(--e-space-2);
}
</style>
