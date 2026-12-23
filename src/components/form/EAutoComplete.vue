<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import EInputWrapper from './EInputWrapper.vue';
import EIcon from '../icon/EIcon.vue';
import { useFormDisabled } from '../../composables/formDisabled';

defineOptions({ inheritAttrs: false });

/**
 * EAutoComplete — mistura de EInputText com ESelect: um campo digitável
 * que, depois de um debounce, emite `@search` com o texto digitado. Quem
 * usa o componente escuta `@search`, busca os dados (API, filtro local,
 * etc.) e atualiza a prop `options` — o componente detecta essa mudança
 * pra saber que a busca terminou e desligar o loading sozinho (não existe
 * uma prop `loading` externa, é tudo interno).
 *
 * As demais props seguem o mesmo padrão do ESelect (`optionLabel`/
 * `optionValue`, `multiple`, `selectAll`, `showClear`) — a diferença é que
 * aqui `options` representa o resultado da última busca, não uma lista
 * fixa, e não existe a prop `filter` (a digitação já é o filtro).
 *
 * @example Busca simples
 * <EAutoComplete
 *   id="pais"
 *   label="País"
 *   placeholder="Select a Country"
 *   :options="resultados"
 *   v-model="form.pais"
 *   @search="buscarPaises"
 * />
 *
 * @example Múltiplo
 * <EAutoComplete id="tags" label="Tags" multiple :options="resultados" v-model="form.tags" @search="buscarTags" />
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

  /** Texto exibido quando o campo está vazio. */
  placeholder: {
    type: String,
    default: '',
  },

  /** Resultado da última busca (atualizado por quem usa o componente, no handler do `@search`). */
  options: {
    type: Array,
    default: () => [],
  },

  /** Atributo da opção usado como label. Se `null`, usa a própria opção como label. */
  optionLabel: {
    type: String,
    default: 'label',
  },

  /** Atributo da opção usado como valor (o que o `v-model` recebe). Se `null`, usa a própria opção como valor. */
  optionValue: {
    type: String,
    default: 'value',
  },

  /** Permite selecionar múltiplas opções — o `v-model` vira um array. */
  multiple: {
    type: Boolean,
    default: false,
  },

  /** Exibe um checkbox para marcar/desmarcar todas as opções do resultado atual de uma vez. Só tem efeito se `multiple` também for `true`. */
  selectAll: {
    type: Boolean,
    default: false,
  },

  /** Texto do checkbox de `selectAll`. */
  selectAllLabel: {
    type: String,
    default: 'Selecionar todos',
  },

  /** Exibe um "×" para limpar a seleção quando há algum valor selecionado. */
  showClear: {
    type: Boolean,
    default: true,
  },

  /** Texto exibido no painel enquanto aguarda a resposta do `@search`. */
  loadingLabel: {
    type: String,
    default: 'Carregando...',
  },

  /** Tempo de debounce (ms) entre parar de digitar e emitir `@search`. */
  debounce: {
    type: Number,
    default: 300,
  },
});

/** Emitido, com debounce, com o texto digitado (já sem espaços nas pontas). Nunca emitido para uma busca vazia. */
const emit = defineEmits(['search']);

const model = defineModel();

const rootRef = ref(null);
const inputRef = ref(null);
const isOpen = ref(false);
const loading = ref(false);
const hasSearched = ref(false);
const queryText = ref('');
const labelCache = ref(new Map());

const formDisabled = useFormDisabled();
const isDisabled = computed(() => props.disabled || formDisabled.value);

let debounceTimer = null;

function getOptionLabel(option) {
  return props.optionLabel === null ? option : option?.[props.optionLabel];
}

function getOptionValue(option) {
  return props.optionValue === null ? option : option?.[props.optionValue];
}

function isSelected(option) {
  const value = getOptionValue(option);
  if (props.multiple) {
    return Array.isArray(model.value) && model.value.includes(value);
  }
  return model.value === value;
}

const hasValue = computed(() => {
  if (props.multiple) return Array.isArray(model.value) && model.value.length > 0;
  return model.value !== null && model.value !== undefined && model.value !== '';
});

function resolveLabel(value) {
  if (labelCache.value.has(value)) return labelCache.value.get(value);

  const found = props.options.find((option) => getOptionValue(option) === value);
  if (found) return getOptionLabel(found);

  return String(value);
}

const idleText = computed(() => {
  if (props.multiple) {
    const values = Array.isArray(model.value) ? model.value : [];
    if (values.length === 0) return '';

    const [first, ...rest] = values.map(resolveLabel);
    return rest.length > 0 ? `${first} (+${rest.length} mais)` : String(first);
  }

  return hasValue.value ? resolveLabel(model.value) : '';
});

// Sincroniza o texto exibido a partir do valor selecionado sempre que ele
// muda vindo de fora (ex.: v-model setado programaticamente) e o campo não
// está em edição — evita sobrescrever o que o usuário está digitando.
watch(idleText, (value) => {
  if (document.activeElement !== inputRef.value) {
    queryText.value = value;
  }
});

onMounted(() => {
  queryText.value = idleText.value;
  document.addEventListener('click', handleDocumentClick);
});

onBeforeUnmount(() => {
  document.removeEventListener('click', handleDocumentClick);
  if (debounceTimer) clearTimeout(debounceTimer);
});

function open() {
  if (isDisabled.value) return;
  isOpen.value = true;
}

function close() {
  isOpen.value = false;
}

function scheduleSearch(query) {
  if (debounceTimer) clearTimeout(debounceTimer);

  const trimmed = query.trim();

  if (!trimmed) {
    loading.value = false;
    hasSearched.value = false;
    close();
    return;
  }

  debounceTimer = setTimeout(() => {
    loading.value = true;
    hasSearched.value = true;
    open();
    emit('search', trimmed);
  }, props.debounce);
}

// A prop `options` muda quando quem consome o componente responde ao
// @search — é esse o único sinal que o componente tem de que a busca
// terminou, já que @search é só um evento (fire-and-forget).
watch(
  () => props.options,
  () => {
    loading.value = false;
  },
);

function onInput(event) {
  const value = event.target.value;
  queryText.value = value;

  if (!props.multiple && hasValue.value) {
    model.value = null;
  }

  scheduleSearch(value);
}

function onFocus() {
  if (hasSearched.value && props.options.length > 0) open();
}

function handleBlur() {
  queryText.value = idleText.value;
}

function selectOption(option) {
  if (isDisabled.value) return;

  const value = getOptionValue(option);
  labelCache.value.set(value, getOptionLabel(option));

  if (!props.multiple) {
    model.value = value;
    queryText.value = idleText.value;
    close();
    return;
  }

  const current = Array.isArray(model.value) ? [...model.value] : [];
  const index = current.indexOf(value);

  if (index === -1) current.push(value);
  else current.splice(index, 1);

  model.value = current;
  queryText.value = '';
  close();
}

const allSelected = computed(() => props.options.length > 0 && props.options.every(isSelected));

function toggleSelectAll() {
  const visibleValues = props.options.map((option) => {
    labelCache.value.set(getOptionValue(option), getOptionLabel(option));
    return getOptionValue(option);
  });
  const current = Array.isArray(model.value) ? model.value : [];

  model.value = allSelected.value
    ? current.filter((value) => !visibleValues.includes(value))
    : Array.from(new Set([...current, ...visibleValues]));
}

function clear(event) {
  event.stopPropagation();
  if (isDisabled.value) return;
  model.value = props.multiple ? [] : null;
  queryText.value = '';
  hasSearched.value = false;
  close();
}

function handleDocumentClick(event) {
  if (isOpen.value && rootRef.value && !rootRef.value.contains(event.target)) {
    close();
  }
}
</script>

<template>
  <div ref="rootRef" class="e-autocomplete" @keydown.esc="close">
    <EInputWrapper :id="id" :label="label" :required="required" :error="error" :help="help" :disabled="isDisabled">
      <template #default="{ describedBy, invalid }">
        <input
          :id="id"
          ref="inputRef"
          :value="queryText"
          type="text"
          role="combobox"
          aria-haspopup="listbox"
          autocomplete="off"
          :aria-expanded="isOpen"
          :aria-describedby="describedBy"
          :aria-invalid="invalid"
          :disabled="isDisabled"
          :placeholder="placeholder"
          style="flex: 1 1 auto; min-width: 0"
          v-bind="$attrs"
          @input="onInput"
          @focus="onFocus"
          @blur="handleBlur"
        />

        <EIcon
          v-if="loading"
          icon="progress_activity"
          size="small"
          class="e-autocomplete__icon e-autocomplete__icon--spin"
        />

        <button
          v-else-if="showClear && hasValue"
          type="button"
          class="e-autocomplete__clear"
          aria-label="Limpar seleção"
          :disabled="isDisabled"
          @click="clear"
        >
          <EIcon icon="close" size="small" />
        </button>
      </template>
    </EInputWrapper>

    <div v-if="isOpen" class="e-autocomplete__panel">
      <div v-if="loading" class="e-autocomplete__status">{{ loadingLabel }}</div>

      <template v-else>
        <label
          v-if="multiple && selectAll && options.length > 0"
          class="e-autocomplete__option e-autocomplete__option--select-all"
        >
          <input type="checkbox" :checked="allSelected" @change="toggleSelectAll" />
          <span>{{ selectAllLabel }}</span>
        </label>

        <ul v-if="options.length > 0" class="e-autocomplete__list" role="listbox" :aria-multiselectable="multiple">
          <li v-for="(option, index) in options" :key="index" role="option" :aria-selected="isSelected(option)">
            <label v-if="multiple" class="e-autocomplete__option">
              <input type="checkbox" :checked="isSelected(option)" @change="selectOption(option)" />
              <slot name="option" :option="option" :selected="isSelected(option)">
                <span>{{ getOptionLabel(option) }}</span>
              </slot>
            </label>

            <button
              v-else
              type="button"
              class="e-autocomplete__option"
              :class="{ 'e-autocomplete__option--selected': isSelected(option) }"
              @click="selectOption(option)"
            >
              <slot name="option" :option="option" :selected="isSelected(option)">
                <span>{{ getOptionLabel(option) }}</span>
              </slot>
            </button>
          </li>
        </ul>

        <div v-else-if="hasSearched" class="e-autocomplete__status">Nenhum resultado encontrado</div>
      </template>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.e-autocomplete {
  position: relative;
}

.e-autocomplete__icon,
.e-autocomplete__clear {
  flex: 0 0 auto;
  color: var(--e-color-text-secondary);
}

.e-autocomplete__icon--spin {
  animation: e-autocomplete-spin 0.8s linear infinite;
}

@keyframes e-autocomplete-spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

.e-autocomplete__clear {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: none;
  background: transparent;
  cursor: pointer;

  &:hover {
    color: var(--e-color-text);
  }

  &:focus-visible {
    outline: 2px solid var(--e-color-primary-border);
    outline-offset: 2px;
    border-radius: var(--e-radius-sm);
  }
}

.e-autocomplete__panel {
  position: absolute;
  top: calc(100% + var(--e-space-1));
  left: 0;
  right: 0;
  z-index: var(--e-z-dropdown);
  max-height: 320px;
  overflow-y: auto;
  background: var(--e-color-surface);
  border: 1px solid var(--e-color-border);
  border-radius: var(--e-radius-md);
  box-shadow: var(--e-shadow-lg);
  padding: var(--e-space-1);
}

.e-autocomplete__status {
  padding: var(--e-space-2);
  font-size: var(--e-font-size-sm);
  color: var(--e-color-text-secondary);
  text-align: center;
}

.e-autocomplete__list {
  list-style: none;
  margin: 0;
  padding: 0;
}

.e-autocomplete__option {
  display: flex;
  align-items: center;
  gap: var(--e-space-2);
  width: 100%;
  padding: var(--e-space-2);
  border: none;
  background: transparent;
  border-radius: var(--e-radius-sm);
  font: inherit;
  font-size: var(--e-font-size-sm);
  color: var(--e-color-text);
  text-align: left;
  cursor: pointer;

  &:hover {
    background: var(--e-color-surface-hover);
  }

  &--select-all {
    border-bottom: 1px solid var(--e-color-border);
    border-radius: 0;
    margin-bottom: var(--e-space-1);
    font-weight: var(--e-font-weight-medium);
  }

  &--selected {
    background: var(--e-color-primary-subtle);
    color: var(--e-color-primary);
    font-weight: var(--e-font-weight-medium);
  }
}
</style>
