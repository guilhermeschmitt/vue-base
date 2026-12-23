<script setup>
import { computed } from 'vue';
import { RouterLink } from 'vue-router';
import EIcon from '../icon/EIcon.vue';
import ETooltip from '../overlay/ETooltip.vue';

// Atributos (class, style, aria-*, ...) vão sempre pro <button>, com ou sem o ETooltip em volta.
defineOptions({ inheritAttrs: false });

// Sem `tooltip`, o botão é renderizado sozinho, sem nenhum elemento em volta (mesmo DOM de antes).
const NoTooltip = (_props, { slots }) => slots.default?.({});

/**
 * EButton — botão de ação padrão da biblioteca.
 *
 * Cobre os quatro estilos semânticos (`type`), três tamanhos, e as variações
 * visuais mais comuns (contornado, fantasma, elevado, arredondado, ícone
 * only, carregando). Usa os design tokens `--e-color-*` da lib, então o
 * white-label é automático — sobrescrevendo os tokens em `:root`, o botão
 * já reflete a nova marca sem precisar tocar no componente.
 *
 * Para conteúdo totalmente customizado (algo que não seja "ícone + texto"),
 * use o slot `#content` — ele substitui a composição padrão de
 * ícones/label, mas o `<button>` (classes, estado, evento de clique)
 * continua sendo controlado pelas props normalmente.
 *
 * @example Botão simples
 * <EButton label="Salvar" @click="onSave" />
 *
 * @example Botão de perigo, contornado, com ícone
 * <EButton type="danger" outlined label="Excluir" prepend-icon="delete" />
 *
 * @example Botão somente ícone (com rótulo acessível)
 * <EButton icon="close" label="Fechar" rounded />
 *
 * @example Link com cara de botão (navega pelo router; vira `<a>`)
 * <EButton label="Open" suffix-icon="arrow_forward" :to="{ name: 'flow.tasks.board' }" />
 *
 * @example Estado de carregamento
 * <EButton label="Enviar" loading-label="Enviando..." :loading="isSubmitting" />
 */

const props = defineProps({
  /**
   * Estilo semântico do botão — define a cor de fundo/borda/texto a partir
   * dos tokens `--e-color-<type>*`.
   * @values 'primary' | 'secondary' | 'success' | 'danger'
   */
  type: {
    type: String,
    default: 'primary',
    validator: (value) => ['primary', 'secondary', 'success', 'danger'].includes(value),
  },

  /** Texto exibido no botão. Ignorado quando `icon` é passado (vira o `aria-label`). */
  label: {
    type: String,
    default: '',
  },

  /**
   * Nome de um ícone Material Symbols (ver EIcon) para um botão "somente
   * ícone" — quando presente, o `label` não é exibido como texto, mas
   * ainda é usado como `aria-label` do botão para acessibilidade.
   */
  icon: {
    type: String,
    default: '',
  },

  /** Nome de um ícone Material Symbols exibido antes do `label`. */
  prependIcon: {
    type: String,
    default: '',
  },

  /** Nome de um ícone Material Symbols exibido depois do `label`. */
  suffixIcon: {
    type: String,
    default: '',
  },

  /**
   * Estado de carregamento: desabilita o botão e substitui `icon`/
   * `prepend-icon`/`suffix-icon`/`label` por um spinner e o `loading-label`.
   */
  loading: {
    type: Boolean,
    default: false,
  },

  /** Texto exibido no lugar do `label` enquanto `loading` é `true`. */
  loadingLabel: {
    type: String,
    default: 'Loading',
  },

  /** Aplica uma sombra de elevação (`--e-shadow-md`) ao botão. */
  raised: {
    type: Boolean,
    default: false,
  },

  /** Bordas totalmente arredondadas (`--e-radius-full`); combinada com `icon`, vira um botão circular. */
  rounded: {
    type: Boolean,
    default: false,
  },

  /**
   * Estilo "fantasma": sem fundo nem borda, apenas o texto/ícone na cor do
   * `type`. Indicado para ações de baixa ênfase.
   */
  ghost: {
    type: Boolean,
    default: false,
  },

  /** Estilo contornado: fundo transparente, borda e texto na cor do `type`. */
  outlined: {
    type: Boolean,
    default: false,
  },

  /**
   * Tamanho do botão.
   * @values 'small' | 'medium' | 'large'
   */
  size: {
    type: String,
    default: 'medium',
    validator: (value) => ['small', 'medium', 'large'].includes(value),
  },

  /** Desabilita o botão: bloqueia o clique e aplica o estilo de desabilitado. */
  disabled: {
    type: Boolean,
    default: false,
  },

  /**
   * Atributo `type` nativo do `<button>` HTML — não confundir com a prop
   * `type` (essa é a cor/estilo). Use `"submit"` para o botão de confirmar
   * de um `<form>` (dispara o submit nativo, incluindo via Enter em um
   * campo de texto do formulário, sem precisar de `@click`).
   * @values 'button' | 'submit' | 'reset'
   */
  nativeType: {
    type: String,
    default: 'button',
    validator: (value) => ['button', 'submit', 'reset'].includes(value),
  },

  /**
   * Texto de um `ETooltip` mostrado no hover/foco do botão — útil principalmente em botão somente
   * ícone, pra dizer o que ele faz (o `label` continua sendo o `aria-label`).
   */
  tooltip: {
    type: String,
    default: '',
  },

  /**
   * Lado em que o tooltip aparece.
   * @values 'top' | 'right' | 'bottom' | 'left'
   */
  tooltipPlacement: {
    type: String,
    default: 'top',
    validator: (value) => ['top', 'right', 'bottom', 'left'].includes(value),
  },

  /**
   * Destino de navegação (o mesmo `to` do `RouterLink`: path ou `{ name, params, query }`). Com ele o botão vira
   * um link de verdade (`<a>` do `RouterLink` — abre em nova aba, leitor de tela anuncia "link"), com o mesmo
   * visual. Desabilitado ou carregando, volta a ser `<button disabled>` (link não tem estado desabilitado).
   */
  to: {
    type: [String, Object],
    default: null,
  },
});

/** Emitido ao clicar no botão. Não é emitido quando `disabled` ou `loading` são `true`. */
const emit = defineEmits(['click']);

const isIconOnly = computed(() => !props.loading && !!props.icon);
const isLink = computed(() => !!props.to && !props.disabled && !props.loading);

function handleClick(event) {
  if (props.disabled || props.loading) return;
  emit('click', event);
}
</script>

<template>
  <component
    :is="tooltip ? ETooltip : NoTooltip"
    v-bind="tooltip ? { text: tooltip, placement: tooltipPlacement, class: 'e-button__tooltip' } : {}"
  >
    <template #default="{ describedBy }">
      <component
        :is="isLink ? RouterLink : 'button'"
        v-bind="$attrs"
        :to="isLink ? to : undefined"
        :aria-describedby="describedBy || $attrs['aria-describedby']"
        :type="isLink ? undefined : nativeType"
        class="e-button"
        :class="[
          `e-button--type-${type}`,
          `e-button--size-${size}`,
          {
            'e-button--raised': raised,
            'e-button--rounded': rounded,
            'e-button--ghost': ghost,
            'e-button--outlined': outlined,
            'e-button--loading': loading,
            'e-button--icon-only': isIconOnly,
          },
        ]"
        :disabled="isLink ? undefined : disabled || loading"
        :aria-label="isIconOnly && label ? label : undefined"
        :aria-busy="loading || undefined"
        @click="handleClick"
      >
        <slot name="content">
          <template v-if="loading">
            <EIcon icon="progress_activity" :size="size" class="e-button__icon e-button__icon--spin" />
            <span class="e-button__label">{{ loadingLabel }}</span>
          </template>

          <template v-else-if="isIconOnly">
            <EIcon :icon="icon" :size="size" class="e-button__icon" />
          </template>

          <template v-else>
            <EIcon v-if="prependIcon" :icon="prependIcon" :size="size" class="e-button__icon" />
            <span v-if="label" class="e-button__label">{{ label }}</span>
            <EIcon v-if="suffixIcon" :icon="suffixIcon" :size="size" class="e-button__icon" />
          </template>
        </slot>
      </component>
    </template>
  </component>
</template>

<style lang="scss" scoped>
// Wrapper do ETooltip (só com `tooltip`): se comporta como o próprio botão no layout (o padrão dele é block).
.e-button__tooltip.e-tooltip {
  display: inline-flex;
}

.e-button {
  --e-button-accent: var(--e-color-primary);
  --e-button-accent-hover: var(--e-color-primary-hover);
  --e-button-accent-active: var(--e-color-primary-active);
  --e-button-contrast: var(--e-color-primary-contrast);

  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--e-space-2);
  font-family: var(--e-font-family-base);
  font-weight: var(--e-font-weight-medium);
  line-height: var(--e-line-height-normal);
  color: var(--e-button-contrast);
  background: var(--e-button-accent);
  border: 1px solid transparent;
  border-radius: var(--e-radius-md);
  cursor: pointer;
  white-space: nowrap;
  text-decoration: none; // com `to` o elemento é um <a>
  transition:
    background var(--e-transition-fast),
    color var(--e-transition-fast),
    border-color var(--e-transition-fast),
    box-shadow var(--e-transition-fast),
    opacity var(--e-transition-fast);

  &:hover:not(:disabled) {
    background: var(--e-button-accent-hover);
  }

  &:active:not(:disabled) {
    background: var(--e-button-accent-active);
  }

  &:focus-visible {
    outline: 2px solid var(--e-button-accent);
    outline-offset: 2px;
  }

  &:disabled {
    cursor: not-allowed;
    opacity: 0.6;
  }

  // ---- type ----
  &--type-secondary {
    --e-button-accent: var(--e-color-secondary);
    --e-button-accent-hover: var(--e-color-secondary-hover);
    --e-button-accent-active: var(--e-color-secondary-active);
    --e-button-contrast: var(--e-color-secondary-contrast);
  }

  &--type-success {
    --e-button-accent: var(--e-color-success);
    --e-button-accent-hover: var(--e-color-success-border);
    --e-button-accent-active: var(--e-color-success-border);
    --e-button-contrast: var(--e-color-primary-contrast);
  }

  &--type-danger {
    --e-button-accent: var(--e-color-danger);
    --e-button-accent-hover: var(--e-color-danger-border);
    --e-button-accent-active: var(--e-color-danger-border);
    --e-button-contrast: var(--e-color-primary-contrast);
  }

  // ---- size ----
  &--size-small {
    padding: var(--e-space-1) var(--e-space-3);
    font-size: var(--e-font-size-sm);
  }

  &--size-medium {
    padding: var(--e-space-2) var(--e-space-4);
    font-size: var(--e-font-size-md);
  }

  &--size-large {
    padding: var(--e-space-3) var(--e-space-6);
    font-size: var(--e-font-size-lg);
  }

  &--icon-only {
    padding: 0;
    flex-shrink: 0;
    transition:
      background var(--e-transition-fast),
      color var(--e-transition-fast),
      border-color var(--e-transition-fast),
      box-shadow var(--e-transition-fast),
      opacity var(--e-transition-fast),
      transform var(--e-transition-fast);

    &.e-button--size-small {
      width: var(--e-space-8);
      height: var(--e-space-8);
    }

    &.e-button--size-medium {
      width: var(--e-space-10);
      height: var(--e-space-10);
    }

    &.e-button--size-large {
      width: var(--e-space-12);
      height: var(--e-space-12);
    }

    &:active:not(:disabled) {
      transform: translateY(1px);
    }

    &:focus-visible {
      outline: none;
      box-shadow: 0 0 0 3px color-mix(in srgb, var(--e-button-accent) 45%, transparent);
    }
  }

  // ---- modificadores ----
  &--raised {
    box-shadow: var(--e-shadow-md);
  }

  &--rounded {
    border-radius: var(--e-radius-full);
  }

  &--outlined {
    background: transparent;
    color: var(--e-button-accent);
    border-color: var(--e-button-accent);

    &:hover:not(:disabled) {
      background: var(--e-button-accent);
      color: var(--e-button-contrast);
    }
  }

  &--ghost {
    background: transparent;
    color: var(--e-button-accent);
    border-color: transparent;

    &:hover:not(:disabled) {
      background: var(--e-color-surface-hover);
    }

    &:active:not(:disabled) {
      background: var(--e-color-surface-hover);
    }
  }

  &--loading {
    cursor: progress;
  }
}

.e-button__icon--spin {
  animation: e-button-spin 0.8s linear infinite;
}

@keyframes e-button-spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}
</style>
