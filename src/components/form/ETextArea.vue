<script setup>
import { computed, nextTick, onMounted, ref, watch } from 'vue';
import EInputWrapper from './EInputWrapper.vue';
import { useFormDisabled } from '../../composables/formDisabled';

defineOptions({ inheritAttrs: false });

/**
 * ETextArea — campo de texto multilinha, usando o EInputWrapper como moldura
 * (que já reseta a borda/estilo nativo de `<textarea>`, então funciona igual
 * aos outros inputs de texto da lib).
 *
 * O valor é controlado via `v-model`. Qualquer outro listener nativo
 * (`@change`, `@blur`, ...) ou atributo (`placeholder`, `rows`,
 * `maxlength`, ...) passado ao componente cai automaticamente no
 * `<textarea>` interno.
 *
 * @example
 * <ETextArea id="observacoes" label="Observações" v-model="form.observacoes" rows="3" />
 *
 * @example Crescendo com o conteúdo
 * <ETextArea id="descricao" label="Descrição" auto-resize v-model="form.descricao" />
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

  /** Faz a altura do campo crescer automaticamente conforme o texto ultrapassa a área visível, em vez de mostrar uma barra de rolagem interna. */
  autoResize: {
    type: Boolean,
    default: true,
  },
});

const model = defineModel({
  type: String,
  default: '',
});

const textareaRef = ref(null);

const formDisabled = useFormDisabled();
const isDisabled = computed(() => props.disabled || formDisabled.value);

// EInputWrapper reseta <textarea> com `all: unset` (:deep()), então essas
// regras precisam ir como style inline pra vencer de forma garantida —
// disputar por especificidade/ordem de bundling contra um `:deep()` com a
// mesma especificidade é frágil (mesma técnica usada em EInputPassword,
// EInputNumber, EInputDate e ESelect).
const textareaStyle = computed(() => ({
  minHeight: '2.5em',
  ...(props.autoResize ? { resize: 'none', overflow: 'hidden' } : {}),
}));

function resize() {
  const el = textareaRef.value;
  if (!props.autoResize || !el) return;

  el.style.height = 'auto';
  el.style.height = `${el.scrollHeight}px`;
}

function onInput() {
  resize();
}

watch(model, () => {
  nextTick(resize);
});

onMounted(resize);
</script>

<template>
  <EInputWrapper :id="id" :label="label" :required="required" :error="error" :help="help" :disabled="isDisabled">
    <template #default="{ describedBy, invalid }">
      <textarea
        :id="id"
        ref="textareaRef"
        v-model="model"
        autocomplete="off"
        :disabled="isDisabled"
        :aria-describedby="describedBy"
        :aria-invalid="invalid"
        :style="textareaStyle"
        v-bind="$attrs"
        @input="onInput"
      />
    </template>
  </EInputWrapper>
</template>
