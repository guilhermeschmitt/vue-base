<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import EInputWrapper from './EInputWrapper.vue';
import EIcon from '../icon/EIcon.vue';
import { formatDisplayDate, parseDisplayDate, parseDigitsOnlyDate, coerceToDate } from '../../utils/dateDisplayFormat';
import { useFormDisabled } from '../../composables/formDisabled';

defineOptions({ inheritAttrs: false });

/**
 * EInputDate — campo de data com calendário em popover, digitável.
 *
 * O `v-model` recebe um `Date` (ou `null`) no modo simples; no modo
 * `range`, recebe um array `[Date | null, Date | null]` (o primeiro sempre
 * anterior ou igual ao segundo). Pra leitura, também aceita string
 * "yyyy-mm-dd" (LocalDate de API Java) sem precisar converter antes —
 * útil pra jogar o valor de um registro carregado direto no v-model; ao
 * escrever (digitação ou seleção no calendário) o componente sempre emite
 * `Date`. O usuário pode digitar a data direto no campo (validada contra
 * `date-format`) ou escolher pelo calendário — os dois caminhos ficam
 * sincronizados.
 *
 * @example Data simples
 * <EInputDate id="nascimento" label="Nascimento" v-model="form.nascimento" :max="new Date()" />
 *
 * @example Intervalo de datas
 * <EInputDate id="periodo" label="Período" range v-model="form.periodo" />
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

  /** Formato de exibição/digitação da data (tokens `dd`, `mm`, `yyyy`). */
  dateFormat: {
    type: String,
    default: 'dd/mm/yyyy',
  },

  /** Menor data selecionável — datas anteriores aparecem desabilitadas no calendário. */
  min: {
    type: Date,
    default: undefined,
  },

  /** Maior data selecionável — datas posteriores aparecem desabilitadas no calendário. */
  max: {
    type: Date,
    default: undefined,
  },

  /** Se `true`, o `v-model` vira um intervalo `[inicio, fim]` em vez de uma data única. */
  range: {
    type: Boolean,
    default: false,
  },
});

const model = defineModel();

const rootRef = ref(null);
const inputRef = ref(null);
const isOpen = ref(false);
const typedText = ref('');
const viewDate = ref(startOfMonth(new Date()));

const formDisabled = useFormDisabled();
const isDisabled = computed(() => props.disabled || formDisabled.value);

const WEEK_DAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

function startOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function startOfDay(date) {
  return date instanceof Date ? new Date(date.getFullYear(), date.getMonth(), date.getDate()) : null;
}

function isSameDay(a, b) {
  return (
    !!a && !!b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
  );
}

// Ponto único de leitura do v-model: normaliza pra `Date` aqui (via
// `coerceToDate`) pra que `displayValue`/`calendarDays`/`open()`, que
// derivam todos de `selection`, nunca precisem lidar com string.
const selection = computed(() => {
  if (props.range) {
    const [start, end] = Array.isArray(model.value) ? model.value : [null, null];
    return { start: coerceToDate(start), end: coerceToDate(end) };
  }
  return { start: coerceToDate(model.value), end: null };
});

// Formata um par start/end explícito (em vez de ler `selection.value`) —
// usado tanto pelo `displayValue` computed (deriva do model atual) quanto por
// qualquer lugar que precise sincronizar `typedText` na hora, logo após
// escrever em `model.value`. Isso importa porque `defineModel()`, quando o
// componente pai tem um `v-model` completo (prop + listener — o caso normal
// de uso), não atualiza `model.value` localmente de forma síncrona: só emite
// o evento e espera o valor voltar pelo prop (round-trip assíncrono). Ler
// `selection`/`displayValue` (que dependem de `model.value`) logo depois de
// escrever nele pegaria o valor ANTERIOR, não o recém-selecionado.
function formatDateRangeText(start, end) {
  if (!start) return '';

  const startStr = formatDisplayDate(start, props.dateFormat);
  if (!props.range || !end) return startStr;

  return `${startStr} - ${formatDisplayDate(end, props.dateFormat)}`;
}

const displayValue = computed(() => {
  const { start, end } = selection.value;
  return formatDateRangeText(start, end);
});

watch(
  displayValue,
  (value) => {
    if (document.activeElement !== inputRef.value) {
      typedText.value = value;
    }
  },
  { immediate: true },
);

const headerLabel = computed(() => viewDate.value.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }));

const calendarDays = computed(() => {
  const year = viewDate.value.getFullYear();
  const month = viewDate.value.getMonth();

  const firstWeekday = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const daysInPrevMonth = new Date(year, month, 0).getDate();

  const days = [];

  for (let i = firstWeekday - 1; i >= 0; i--) {
    days.push({ date: new Date(year, month - 1, daysInPrevMonth - i), outside: true });
  }

  for (let day = 1; day <= daysInMonth; day++) {
    days.push({ date: new Date(year, month, day), outside: false });
  }

  let nextDay = 1;
  while (days.length < 42) {
    days.push({ date: new Date(year, month + 1, nextDay), outside: true });
    nextDay += 1;
  }

  const today = startOfDay(new Date());
  const min = props.min ? startOfDay(props.min) : null;
  const max = props.max ? startOfDay(props.max) : null;
  const { start, end } = selection.value;

  return days.map((day) => {
    const disabled = (min && day.date < min) || (max && day.date > max);
    const inRange = props.range && start && end && day.date > start && day.date < end;

    return {
      ...day,
      disabled,
      isToday: isSameDay(day.date, today),
      isRangeStart: props.range && isSameDay(day.date, start),
      isRangeEnd: props.range && isSameDay(day.date, end),
      isSelected: !props.range && isSameDay(day.date, start),
      inRange,
    };
  });
});

function open() {
  if (isDisabled.value) return;

  const { start } = selection.value;
  viewDate.value = startOfMonth(start || new Date());
  isOpen.value = true;
}

function close() {
  isOpen.value = false;
}

function previousMonth() {
  viewDate.value = new Date(viewDate.value.getFullYear(), viewDate.value.getMonth() - 1, 1);
}

function nextMonth() {
  viewDate.value = new Date(viewDate.value.getFullYear(), viewDate.value.getMonth() + 1, 1);
}

function selectDay(day) {
  if (day.disabled) return;

  if (day.outside) {
    viewDate.value = startOfMonth(day.date);
  }

  if (!props.range) {
    model.value = day.date;
    typedText.value = formatDateRangeText(day.date, null);
    close();
    return;
  }

  const { start, end } = selection.value;

  if (!start || (start && end)) {
    model.value = [day.date, null];
    typedText.value = formatDateRangeText(day.date, null);
    return;
  }

  if (day.date < start) {
    model.value = [day.date, null];
    typedText.value = formatDateRangeText(day.date, null);
    return;
  }

  model.value = [start, day.date];
  typedText.value = formatDateRangeText(start, day.date);
  close();
}

function commitTypedText() {
  const text = typedText.value.trim();
  let start = null;
  let end = null;

  if (text && !props.range) {
    start = parseDisplayDate(text, props.dateFormat) ?? parseDigitsOnlyDate(text, props.dateFormat);
  } else if (text) {
    const [startText, endText] = text.split('-').map((part) => part.trim());
    const parsedStart = startText
      ? (parseDisplayDate(startText, props.dateFormat) ?? parseDigitsOnlyDate(startText, props.dateFormat))
      : null;
    const parsedEnd = endText
      ? (parseDisplayDate(endText, props.dateFormat) ?? parseDigitsOnlyDate(endText, props.dateFormat))
      : null;

    if (parsedStart && (!parsedEnd || parsedStart <= parsedEnd)) {
      start = parsedStart;
      end = parsedEnd;
    }
  }

  model.value = props.range ? [start, end] : start;

  // sincroniza a partir de start/end direto (não de `displayValue`/`model`):
  // `defineModel()` não ecoa `model.value` de volta de forma síncrona quando
  // o componente pai tem um v-model completo (prop + listener, o caso normal
  // de uso) — reler `displayValue.value` aqui pegaria o valor ANTERIOR ao
  // que acabamos de escrever, não o novo.
  typedText.value = formatDateRangeText(start, end);
}

function handleBlur() {
  commitTypedText();
}

function handleKeydownEnter() {
  commitTypedText();
  close();
}

function handleDocumentClick(event) {
  if (isOpen.value && rootRef.value && !rootRef.value.contains(event.target)) {
    close();
  }
}

onMounted(() => {
  document.addEventListener('click', handleDocumentClick);
});

onBeforeUnmount(() => {
  document.removeEventListener('click', handleDocumentClick);
});
</script>

<template>
  <div ref="rootRef" class="e-input-date">
    <EInputWrapper :id="id" :label="label" :required="required" :error="error" :help="help" :disabled="isDisabled">
      <template #default="{ describedBy, invalid }">
        <input
          :id="id"
          ref="inputRef"
          v-model="typedText"
          type="text"
          autocomplete="off"
          :placeholder="range ? `${dateFormat} - ${dateFormat}` : dateFormat"
          :disabled="isDisabled"
          :aria-describedby="describedBy"
          :aria-invalid="invalid"
          style="flex: 1 1 auto; min-width: 0"
          v-bind="$attrs"
          @focus="open"
          @blur="handleBlur"
          @keydown.enter="handleKeydownEnter"
        />

        <EIcon icon="calendar_today" size="small" class="e-input-date__icon" />
      </template>
    </EInputWrapper>

    <div v-if="isOpen" class="e-input-date__panel" @mousedown.prevent>
      <div class="e-input-date__header">
        <button type="button" class="e-input-date__nav" aria-label="Mês anterior" @click="previousMonth">
          <EIcon icon="chevron_left" size="small" />
        </button>

        <span class="e-input-date__header-label">{{ headerLabel }}</span>

        <button type="button" class="e-input-date__nav" aria-label="Próximo mês" @click="nextMonth">
          <EIcon icon="chevron_right" size="small" />
        </button>
      </div>

      <div class="e-input-date__weekdays">
        <span v-for="day in WEEK_DAYS" :key="day">{{ day }}</span>
      </div>

      <div class="e-input-date__grid">
        <button
          v-for="(day, index) in calendarDays"
          :key="index"
          type="button"
          class="e-input-date__day"
          :class="{
            'e-input-date__day--outside': day.outside,
            'e-input-date__day--today': day.isToday,
            'e-input-date__day--selected': day.isSelected || day.isRangeStart || day.isRangeEnd,
            'e-input-date__day--in-range': day.inRange,
          }"
          :disabled="day.disabled"
          @click="selectDay(day)"
        >
          {{ day.date.getDate() }}
        </button>
      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.e-input-date {
  position: relative;
}

.e-input-date__icon {
  flex: 0 0 auto;
  color: var(--e-color-text-secondary);
  pointer-events: none;
}

.e-input-date__panel {
  position: absolute;
  top: calc(100% + var(--e-space-1));
  left: 0;
  z-index: var(--e-z-dropdown);
  width: 280px;
  padding: var(--e-space-3);
  background: var(--e-color-surface);
  border: 1px solid var(--e-color-border);
  border-radius: var(--e-radius-md);
  box-shadow: var(--e-shadow-lg);
}

.e-input-date__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: var(--e-space-3);
}

.e-input-date__header-label {
  font-size: var(--e-font-size-sm);
  font-weight: var(--e-font-weight-semibold);
  color: var(--e-color-text);
  text-transform: capitalize;
}

.e-input-date__nav {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: none;
  background: transparent;
  color: var(--e-color-text-secondary);
  cursor: pointer;
  border-radius: var(--e-radius-sm);

  &:hover {
    background: var(--e-color-surface-hover);
    color: var(--e-color-text);
  }

  &:focus-visible {
    outline: 2px solid var(--e-color-primary-border);
    outline-offset: 2px;
  }
}

.e-input-date__weekdays {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  margin-bottom: var(--e-space-1);

  span {
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: var(--e-font-size-xs);
    font-weight: var(--e-font-weight-semibold);
    color: var(--e-color-text-secondary);
    padding: var(--e-space-1) 0;
  }
}

.e-input-date__grid {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 2px;
}

.e-input-date__day {
  display: flex;
  align-items: center;
  justify-content: center;
  aspect-ratio: 1;
  border: none;
  background: transparent;
  border-radius: var(--e-radius-full);
  font-size: var(--e-font-size-sm);
  color: var(--e-color-text);
  cursor: pointer;

  &:hover:not(:disabled) {
    background: var(--e-color-surface-hover);
  }

  &:focus-visible {
    outline: 2px solid var(--e-color-primary-border);
    outline-offset: 1px;
  }

  &--outside {
    color: var(--e-color-text-disabled);
  }

  &--today {
    background: var(--e-color-surface-hover);
    font-weight: var(--e-font-weight-semibold);
  }

  &--in-range {
    background: var(--e-color-primary-subtle);
    border-radius: 0;
  }

  &--selected {
    background: var(--e-color-primary);
    color: var(--e-color-primary-contrast);
    font-weight: var(--e-font-weight-semibold);
  }

  &:disabled {
    color: var(--e-color-text-disabled);
    cursor: not-allowed;
    background: transparent;
  }
}
</style>
