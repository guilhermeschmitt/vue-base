<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import EInputWrapper from './EInputWrapper.vue';
import EIcon from '../icon/EIcon.vue';
import { useFormDisabled } from '../../composables/formDisabled';

defineOptions({ inheritAttrs: false });

/**
 * ESelect — combobox customizado (não é um `<select>` nativo, para suportar
 * filtro, seleção múltipla com checkboxes, "selecionar todos" e opções com
 * conteúdo customizado).
 *
 * O `v-model` recebe o valor de `optionValue` da opção escolhida (ou a
 * própria opção, se `optionValue` for `null`); no modo `multiple`, recebe um
 * array desses valores.
 *
 * Use o slot `#option` para customizar como cada opção é renderizada (ex.:
 * bandeira + nome do país) — recebe `{ option, selected }`.
 *
 * A listagem é teleportada pro `<body>` com posição fixa (calculada a partir
 * do campo), então não é cortada por pai com `overflow` (célula de `ETable`,
 * conteúdo com rolagem do `EModal`) e fica acima do modal. Abre pra cima
 * quando não cabe embaixo e acompanha a rolagem/redimensionamento enquanto
 * está aberta.
 *
 * @example Simples
 * <ESelect id="categoria" label="Categoria" :options="categorias" v-model="form.categoria" />
 *
 * @example Múltiplo, com filtro e "selecionar todos"
 * <ESelect
 *   id="cidades"
 *   label="Cidades"
 *   multiple
 *   filter
 *   select-all
 *   :options="cidades"
 *   v-model="form.cidades"
 * />
 *
 * @example Slot de opção customizada
 * <ESelect id="pais" label="País" :options="paises" v-model="form.pais">
 *   <template #option="{ option }">
 *     <img :src="option.flag" width="16" /> {{ option.label }}
 *   </template>
 * </ESelect>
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

  /** Texto exibido quando nada está selecionado. */
  placeholder: {
    type: String,
    default: '',
  },

  /** Lista de opções — cada item pode ser um objeto ou um valor primitivo (ver `optionLabel`/`optionValue`). */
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

  /** Exibe um checkbox para marcar/desmarcar todas as opções visíveis de uma vez. Só tem efeito se `multiple` também for `true`. */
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

  /** Exibe um campo de busca no topo da listagem, filtrando as opções pelo label. */
  filter: {
    type: Boolean,
    default: false,
  },

  /** Estado de carregamento: exibe um spinner no lugar do "×" e o `loading-label` no lugar do valor, e bloqueia a abertura da listagem. */
  loading: {
    type: Boolean,
    default: false,
  },

  /** Texto exibido no lugar do valor enquanto `loading` é `true`. */
  loadingLabel: {
    type: String,
    default: 'Carregando...',
  },
});

const model = defineModel();

const rootRef = ref(null);
const inputRef = ref(null);
const isOpen = ref(false);
const filterText = ref('');

const formDisabled = useFormDisabled();
const isDisabled = computed(() => props.disabled || formDisabled.value);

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

const selectedLabels = computed(() => {
  if (props.multiple) {
    const values = Array.isArray(model.value) ? model.value : [];
    return props.options.filter((option) => values.includes(getOptionValue(option))).map(getOptionLabel);
  }

  const found = props.options.find((option) => getOptionValue(option) === model.value);
  return found ? [getOptionLabel(found)] : [];
});

const displayValue = computed(() => {
  if (props.loading) return props.loadingLabel;

  if (selectedLabels.value.length === 0) return '';

  const [first, ...rest] = selectedLabels.value;
  return rest.length > 0 ? `${first} (+${rest.length} mais)` : String(first);
});

const filteredOptions = computed(() => {
  if (!props.filter || !filterText.value.trim()) return props.options;

  const needle = filterText.value.trim().toLowerCase();
  return props.options.filter((option) =>
    String(getOptionLabel(option) ?? '')
      .toLowerCase()
      .includes(needle),
  );
});

const allFilteredSelected = computed(() => filteredOptions.value.length > 0 && filteredOptions.value.every(isSelected));

// Listagem teleportada: posição fixa medida a partir da caixa do campo.
const panelRef = ref(null);
const panelStyle = ref({});

// Mesmos valores de `--e-space-1` (4px) e do `max-height` padrão da listagem.
const PANEL_GAP = 4;
const PANEL_MAX_HEIGHT = 320;
const PANEL_MIN_HEIGHT = 120;

function updatePanelPosition() {
  const anchor = rootRef.value?.querySelector('.e-input-wrapper__box') ?? rootRef.value;
  if (!anchor) return;

  const rect = anchor.getBoundingClientRect();
  const below = window.innerHeight - rect.bottom - PANEL_GAP * 2;
  const above = rect.top - PANEL_GAP * 2;
  // Abre pra cima só quando embaixo não cabe nem o mínimo e em cima tem mais espaço.
  const upward = below < Math.min(PANEL_MAX_HEIGHT, PANEL_MIN_HEIGHT * 2) && above > below;
  const maxHeight = Math.max(Math.min(PANEL_MAX_HEIGHT, upward ? above : below), PANEL_MIN_HEIGHT);

  panelStyle.value = {
    left: `${rect.left}px`,
    width: `${rect.width}px`,
    maxHeight: `${maxHeight}px`,
    ...(upward
      ? { bottom: `${window.innerHeight - rect.top + PANEL_GAP}px` }
      : { top: `${rect.bottom + PANEL_GAP}px` }),
  };
}

function open() {
  if (isDisabled.value || props.loading) return;
  updatePanelPosition();
  isOpen.value = true;
  // Capture: pega a rolagem de qualquer ancestral (célula da tabela, conteúdo do modal), não só a da página.
  window.addEventListener('scroll', updatePanelPosition, true);
  window.addEventListener('resize', updatePanelPosition);
  nextTick(() => panelRef.value?.querySelector('.e-select__filter-input')?.focus());
}

function close() {
  isOpen.value = false;
  filterText.value = '';
  window.removeEventListener('scroll', updatePanelPosition, true);
  window.removeEventListener('resize', updatePanelPosition);
}

function toggleOpen() {
  if (isOpen.value) close();
  else open();
}

function selectOption(option) {
  if (isDisabled.value || props.loading) return;

  const value = getOptionValue(option);

  if (!props.multiple) {
    model.value = value;
    close();
    return;
  }

  const current = Array.isArray(model.value) ? [...model.value] : [];
  const index = current.indexOf(value);

  if (index === -1) current.push(value);
  else current.splice(index, 1);

  model.value = current;
}

function toggleSelectAll() {
  const visibleValues = filteredOptions.value.map(getOptionValue);
  const current = Array.isArray(model.value) ? model.value : [];

  model.value = allFilteredSelected.value
    ? current.filter((value) => !visibleValues.includes(value))
    : Array.from(new Set([...current, ...visibleValues]));
}

function clear(event) {
  event.stopPropagation();
  if (isDisabled.value) return;
  model.value = props.multiple ? [] : null;
}

function handleDocumentClick(event) {
  if (!isOpen.value || !rootRef.value) return;
  // A listagem está no <body>, fora do rootRef — clicar nela não é "clicar fora".
  if (rootRef.value.contains(event.target) || panelRef.value?.contains(event.target)) return;
  close();
}

onMounted(() => {
  document.addEventListener('click', handleDocumentClick);
});

onBeforeUnmount(() => {
  document.removeEventListener('click', handleDocumentClick);
  close();
});
</script>

<template>
  <div ref="rootRef" class="e-select" @keydown.esc="close">
    <EInputWrapper :id="id" :label="label" :required="required" :error="error" :help="help" :disabled="isDisabled">
      <template #default="{ describedBy, invalid }">
        <input
          :id="id"
          ref="inputRef"
          type="text"
          readonly
          role="combobox"
          aria-haspopup="listbox"
          autocomplete="off"
          :aria-expanded="isOpen"
          :aria-describedby="describedBy"
          :aria-invalid="invalid"
          :disabled="isDisabled"
          :placeholder="placeholder"
          :value="displayValue"
          style="flex: 1 1 auto; min-width: 0; cursor: pointer"
          v-bind="$attrs"
          @click="toggleOpen"
          @keydown.enter.prevent="toggleOpen"
          @keydown.space.prevent="toggleOpen"
          @keydown.down.prevent="open"
        />

        <EIcon v-if="loading" icon="progress_activity" size="small" class="e-select__icon e-select__icon--spin" />

        <button
          v-else-if="showClear && hasValue"
          type="button"
          class="e-select__clear"
          aria-label="Limpar seleção"
          :disabled="isDisabled"
          @click="clear"
        >
          <EIcon icon="close" size="small" />
        </button>

        <EIcon
          icon="expand_more"
          size="small"
          class="e-select__chevron"
          :class="{ 'e-select__chevron--open': isOpen }"
        />
      </template>
    </EInputWrapper>

    <Teleport to="body">
      <div v-if="isOpen" ref="panelRef" class="e-select__panel" :style="panelStyle" @keydown.esc="close">
        <div v-if="filter" class="e-select__filter">
          <EIcon icon="search" size="small" />
          <input v-model="filterText" type="text" class="e-select__filter-input" placeholder="Buscar..." />
        </div>

        <label v-if="multiple && selectAll" class="e-select__option e-select__option--select-all">
          <input type="checkbox" :checked="allFilteredSelected" @change="toggleSelectAll" />
          <span>{{ selectAllLabel }}</span>
        </label>

        <ul class="e-select__list" role="listbox" :aria-multiselectable="multiple">
          <li v-for="(option, index) in filteredOptions" :key="index" role="option" :aria-selected="isSelected(option)">
            <label v-if="multiple" class="e-select__option">
              <input type="checkbox" :checked="isSelected(option)" @change="selectOption(option)" />
              <slot name="option" :option="option" :selected="isSelected(option)">
                <span>{{ getOptionLabel(option) }}</span>
              </slot>
            </label>

            <button
              v-else
              type="button"
              class="e-select__option"
              :class="{ 'e-select__option--selected': isSelected(option) }"
              @click="selectOption(option)"
            >
              <slot name="option" :option="option" :selected="isSelected(option)">
                <span>{{ getOptionLabel(option) }}</span>
              </slot>
            </button>
          </li>

          <li v-if="filteredOptions.length === 0" class="e-select__empty">Nenhum resultado encontrado</li>
        </ul>
      </div>
    </Teleport>
  </div>
</template>

<style lang="scss" scoped>
.e-select {
  position: relative;
}

.e-select__icon,
.e-select__clear,
.e-select__chevron {
  flex: 0 0 auto;
  color: var(--e-color-text-secondary);
}

.e-select__icon--spin {
  animation: e-select-spin 0.8s linear infinite;
}

@keyframes e-select-spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

.e-select__clear {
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

.e-select__chevron {
  transition: transform var(--e-transition-fast);

  &--open {
    transform: rotate(180deg);
  }
}

// Teleportada pro <body>: `top`/`bottom`, `left`, `width` e `max-height` vêm de `updatePanelPosition`.
// z-index de popover (acima do modal) — dentro de um EModal a listagem tem que ficar por cima dele.
.e-select__panel {
  position: fixed;
  z-index: var(--e-z-popover);
  max-height: 320px;
  overflow-y: auto;
  background: var(--e-color-surface);
  border: 1px solid var(--e-color-border);
  border-radius: var(--e-radius-md);
  box-shadow: var(--e-shadow-lg);
  padding: var(--e-space-1);
}

.e-select__filter {
  display: flex;
  align-items: center;
  gap: var(--e-space-2);
  padding: var(--e-space-1) var(--e-space-2);
  margin-bottom: var(--e-space-1);
  border: 1px solid var(--e-color-border);
  border-radius: var(--e-radius-sm);
  color: var(--e-color-text-secondary);
}

.e-select__filter-input {
  all: unset;
  flex: 1 1 auto;
  min-width: 0;
  font: inherit;
  color: var(--e-color-text);
}

.e-select__list {
  list-style: none;
  margin: 0;
  padding: 0;
}

.e-select__empty {
  padding: var(--e-space-2);
  font-size: var(--e-font-size-sm);
  color: var(--e-color-text-secondary);
  text-align: center;
}

.e-select__option {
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
