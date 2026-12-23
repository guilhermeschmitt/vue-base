<script setup>
import { computed, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue';
import FullCalendar from '@fullcalendar/vue3';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import listPlugin from '@fullcalendar/list';
import interactionPlugin from '@fullcalendar/interaction';
import EButton from '../button/EButton.vue';
import ERadioButtonGroup from '../form/ERadioButtonGroup.vue';
import { parseApiDate, timeFormatter, toIsoDate } from '../../utils/dateTimeFormatter';

/**
 * ECalendar — calendário de eventos (FullCalendar por baixo: mês, semana, dia e lista), com a barra da lib (Today,
 * anterior/próximo, título e a troca de visualização segmentada) e as cores dos tokens — claro/escuro sozinhos.
 *
 * Cada evento: `{ id, title, start, end?, allDay?, tone?, pending?, background?, ariaLabel?, data? }`.
 * - `start`/`end`: `Date` ou ISO (`"2026-10-05"` / `"2026-10-05T09:00"`). Com `allDay`, o `end` é o **último dia**
 *   (inclusivo) — a conversão pro fim exclusivo do FullCalendar fica aqui dentro.
 * - `tone`: `primary | secondary | success | warning | danger | info` (padrão `primary`) — cor da barra.
 * - `pending`: só o contorno tracejado, sem preenchimento (ex. aguardando aprovação). Diga isso no `title` também.
 * - `background`: além da barra, pinta o(s) dia(s) inteiro(s) no tom (ex. feriado).
 * - `data`: o que quiser de volta no `event-click`.
 *
 * O calendário não busca nada: a cada troca de período emite `range` (`{ start, end }`, datas ISO inclusivas) e o
 * consumidor carrega os eventos desse intervalo. Eventos são focáveis (Tab) e abrem com Enter/Espaço, como no clique.
 * Com `selectable`, clicar/arrastar em dias ou horários emite `select` (`{ allDay, startDate, endDate, startTime,
 * endTime }`, fim inclusivo, horas `"HH:mm"` ou `null`) — ex. pra abrir o cadastro já com o período.
 *
 * @example
 * <ECalendar
 *   v-model:view="view"
 *   v-model:date="date"
 *   label="Team calendar"
 *   :events="events"
 *   :loading="loading"
 *   selectable
 *   @range="load"
 *   @event-click="open"
 *   @select="create"
 * />
 */
const props = defineProps({
  /** Eventos a exibir (ver o formato acima). */
  events: {
    type: Array,
    default: () => [],
  },

  /** Nome acessível do calendário (a região inteira). */
  label: {
    type: String,
    required: true,
  },

  /** Clicar/arrastar em dias ou horários livres emite `select`. */
  selectable: {
    type: Boolean,
    default: false,
  },

  /** Enquanto `true`, o grade fica esmaecida e marcada `aria-busy` (os eventos anteriores continuam visíveis). */
  loading: {
    type: Boolean,
    default: false,
  },

  /** Primeiro dia da semana (0 = domingo, 1 = segunda). */
  firstDay: {
    type: Number,
    default: 0,
  },

  /** Texto da visualização em lista sem eventos no período. */
  emptyText: {
    type: String,
    default: 'Nothing scheduled in this period.',
  },
});

const emit = defineEmits(['range', 'event-click', 'select']);

/** @values 'month' | 'week' | 'day' | 'list' */
const view = defineModel('view', { type: String, default: 'month' });

/** Um dia dentro do período exibido (ISO `"2026-10-05"`); vazio = hoje. Atualizado ao navegar. */
const date = defineModel('date', { type: String, default: '' });

const VIEWS = {
  month: 'dayGridMonth',
  week: 'timeGridWeek',
  day: 'timeGridDay',
  list: 'listMonth',
};
const VIEW_OPTIONS = [
  { label: 'Month', value: 'month' },
  { label: 'Week', value: 'week' },
  { label: 'Day', value: 'day' },
  { label: 'List', value: 'list' },
];
const STEP_LABEL = { month: 'month', week: 'week', day: 'day', list: 'month' };
const TONES = ['primary', 'secondary', 'success', 'warning', 'danger', 'info'];
const TIME_FORMAT = { hour: '2-digit', minute: '2-digit', hour12: false };
const DAY = 86_400_000;

const viewsLabelId = `${useId()}-views`;
const calendarRef = ref(null);
const title = ref('');
const showsToday = ref(true);
const api = () => calendarRef.value?.getApi();

const currentView = computed(() => (VIEWS[view.value] ? view.value : 'month'));
const toneOf = (event) => (TONES.includes(event.tone) ? event.tone : 'primary');

function exclusiveEnd(event) {
  if (!event.allDay) return event.end ?? undefined;
  const last = parseApiDate(event.end ?? event.start);
  return last ? toIsoDate(new Date(last.getFullYear(), last.getMonth(), last.getDate() + 1)) : undefined;
}

const calendarEvents = computed(() =>
  props.events.flatMap((event) => {
    const tone = toneOf(event);
    const base = {
      id: String(event.id),
      title: event.title,
      start: event.start,
      end: exclusiveEnd(event),
      allDay: !!event.allDay,
      classNames: [
        'e-calendar__event',
        `e-calendar__event--${tone}`,
        event.pending && 'e-calendar__event--pending',
      ].filter(Boolean),
      extendedProps: { source: event },
    };
    if (!event.background) return [base];
    return [
      {
        ...base,
        id: `${base.id}-background`,
        display: 'background',
        title: '',
        classNames: ['e-calendar__day-fill', `e-calendar__day-fill--${tone}`],
      },
      base,
    ];
  }),
);

function onDatesSet(info) {
  title.value = info.view.title;
  const today = new Date();
  showsToday.value = info.view.currentStart <= today && today < info.view.currentEnd;
  date.value = toIsoDate(api()?.getDate() ?? info.view.currentStart);
  emit('range', {
    start: toIsoDate(info.start),
    end: toIsoDate(new Date(info.end.getTime() - DAY)),
  });
}

function openEvent(event) {
  emit('event-click', event.extendedProps.source);
}

// Barra focável e acionável pelo teclado (o FullCalendar só torna focável evento com `url`).
function onEventDidMount(info) {
  if (info.event.display === 'background') return;
  const source = info.event.extendedProps.source;
  const target = info.el.querySelector('.fc-list-event-title a') || info.el;
  target.setAttribute('tabindex', '0');
  target.setAttribute('role', 'button');
  target.setAttribute('aria-label', source.ariaLabel || source.title);
  target.addEventListener('keydown', (keyEvent) => {
    if (keyEvent.key !== 'Enter' && keyEvent.key !== ' ') return;
    keyEvent.preventDefault();
    openEvent(info.event);
  });
}

function onSelect(info) {
  const last = info.allDay ? new Date(info.end.getTime() - DAY) : info.end;
  emit('select', {
    allDay: info.allDay,
    startDate: toIsoDate(info.start),
    endDate: toIsoDate(last),
    startTime: info.allDay ? null : timeFormatter(info.start, null),
    endTime: info.allDay ? null : timeFormatter(info.end, null),
  });
  api()?.unselect();
}

const isTimeGrid = computed(() => currentView.value === 'week' || currentView.value === 'day');

const options = computed(() => ({
  plugins: [dayGridPlugin, timeGridPlugin, listPlugin, interactionPlugin],
  initialView: VIEWS[currentView.value],
  initialDate: date.value || undefined,
  headerToolbar: false,
  height: isTimeGrid.value ? 680 : 'auto',
  firstDay: props.firstDay,
  nowIndicator: true,
  dayMaxEvents: true,
  eventDisplay: 'block',
  scrollTime: '08:00:00',
  eventTimeFormat: TIME_FORMAT,
  views: {
    timeGrid: { dayHeaderFormat: { weekday: 'short', day: 'numeric' } },
    dayGridMonth: { dayHeaderFormat: { weekday: 'short' } },
  },
  slotLabelFormat: TIME_FORMAT,
  allDayText: 'All day',
  noEventsText: props.emptyText,
  selectable: props.selectable,
  selectMirror: true,
  selectLongPressDelay: 300,
  events: calendarEvents.value,
  datesSet: onDatesSet,
  eventClick: (info) => openEvent(info.event),
  eventDidMount: onEventDidMount,
  select: onSelect,
}));

watch(currentView, (next) => {
  const calendar = api();
  if (calendar && calendar.view.type !== VIEWS[next]) calendar.changeView(VIEWS[next]);
});

watch(date, (next) => {
  const calendar = api();
  if (calendar && next && next !== toIsoDate(calendar.getDate())) calendar.gotoDate(next);
});

// O FullCalendar só remede a grade no resize da janela; o contêiner também muda de largura sozinho (sidebar
// abrindo/fechando, montagem antes do layout assentar) e a tabela ficava presa na largura antiga.
const bodyRef = ref(null);
let resizeObserver = null;
onMounted(() => {
  resizeObserver = new ResizeObserver(() => api()?.updateSize());
  resizeObserver.observe(bodyRef.value);
});
onBeforeUnmount(() => resizeObserver?.disconnect());

defineExpose({ api });
</script>

<template>
  <section class="e-calendar" :aria-label="label" :aria-busy="loading || undefined">
    <div class="e-calendar__toolbar">
      <div class="e-calendar__nav">
        <EButton
          icon="chevron_left"
          :label="`Previous ${STEP_LABEL[currentView]}`"
          type="secondary"
          ghost
          size="small"
          @click="api()?.prev()"
        />
        <EButton
          icon="chevron_right"
          :label="`Next ${STEP_LABEL[currentView]}`"
          type="secondary"
          ghost
          size="small"
          @click="api()?.next()"
        />
        <h2 class="e-calendar__title" aria-live="polite">{{ title }}</h2>
      </div>

      <span :id="viewsLabelId" class="e-calendar__sr-only">View</span>
      <div class="e-calendar__views">
        <EButton label="Today" type="secondary" outlined size="small" :disabled="showsToday" @click="api()?.today()" />
        <ERadioButtonGroup v-model="view" :labelledby="viewsLabelId" segmented :options="VIEW_OPTIONS" />
      </div>
    </div>

    <div ref="bodyRef" class="e-calendar__body" :class="{ 'e-calendar__body--loading': loading }">
      <FullCalendar ref="calendarRef" :options="options" />
    </div>
  </section>
</template>

<style lang="scss" scoped>
.e-calendar {
  // Tema do FullCalendar pelas variáveis dele, apontando pros tokens da lib.
  --fc-border-color: var(--e-color-border);
  --fc-page-bg-color: var(--e-color-surface);
  --fc-neutral-bg-color: var(--e-color-bg);
  --fc-neutral-text-color: var(--e-color-text-secondary);
  --fc-today-bg-color: transparent;
  --fc-now-indicator-color: var(--e-color-danger);
  --fc-highlight-color: var(--e-color-primary-subtle);
  --fc-list-event-hover-bg-color: var(--e-color-surface-hover);
  --fc-small-font-size: var(--e-font-size-xs);
  --fc-event-bg-color: var(--e-color-primary-subtle);
  --fc-event-border-color: var(--e-color-primary);
  --fc-event-text-color: var(--e-color-text);
  --fc-event-selected-overlay-color: transparent;
  --fc-bg-event-opacity: 1;
  --fc-more-link-bg-color: transparent;
  --fc-more-link-text-color: var(--e-color-text-secondary);

  display: flex;
  flex-direction: column;
  gap: var(--e-space-4);
  min-width: 0;
}

.e-calendar__toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--e-space-3);
}

.e-calendar__nav {
  display: flex;
  align-items: center;
  gap: var(--e-space-1);
  min-width: 0;
}

// "Today" esticado na altura da troca de visualização, as duas peças lado a lado.
.e-calendar__views {
  display: flex;
  flex-wrap: wrap;
  align-items: stretch;
  gap: var(--e-space-2);
}

.e-calendar__title {
  margin: 0 0 0 var(--e-space-2);
  font-family: var(--e-font-family-base);
  font-size: var(--e-font-size-lg);
  font-weight: var(--e-font-weight-semibold);
  color: var(--e-color-text);
  white-space: nowrap;
}

// O nome "View" da troca fica só pro leitor de tela: visualmente ela já se explica.
.e-calendar__sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

.e-calendar__body {
  min-width: 0;
  transition: opacity 0.15s ease;

  &--loading {
    opacity: 0.6;
  }
}

.e-calendar__body :deep(.fc) {
  font-family: var(--e-font-family-base);
  font-size: var(--e-font-size-sm);
  color: var(--e-color-text);

  a {
    color: inherit;
    text-decoration: none;
  }

  .fc-scrollgrid {
    border-radius: var(--e-radius-md);
    overflow: hidden;
  }

  .fc-col-header-cell-cushion {
    padding: var(--e-space-2) var(--e-space-1);
    font-weight: var(--e-font-weight-medium);
    color: var(--e-color-text-secondary);
  }

  .fc-daygrid-day-number {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 1.75rem;
    height: 1.75rem;
    margin: var(--e-space-1);
    padding: 0 var(--e-space-1);
    border-radius: 999px;
    font-variant-numeric: tabular-nums;
    color: var(--e-color-text-secondary);
  }

  // Hoje: o número num círculo cheio, sem pintar a célula (o fundo fica livre pros feriados).
  .fc-day-today .fc-daygrid-day-number {
    background: var(--e-color-primary);
    color: var(--e-color-primary-contrast);
    font-weight: var(--e-font-weight-semibold);
  }

  .fc-day-other .fc-daygrid-day-number {
    color: var(--e-color-text-disabled);
  }

  .fc-timegrid-slot-label-cushion,
  .fc-timegrid-axis-cushion {
    font-size: var(--e-font-size-xs);
    color: var(--e-color-text-secondary);
    font-variant-numeric: tabular-nums;
  }

  .fc-timegrid-col.fc-day-today {
    background: color-mix(in srgb, var(--e-color-primary-subtle) 40%, transparent);
  }

  .fc-daygrid-more-link {
    font-size: var(--e-font-size-xs);
    font-weight: var(--e-font-weight-medium);
  }

  .fc-popover {
    background: var(--e-color-surface);
    border-color: var(--e-color-border);
    border-radius: var(--e-radius-md);
    box-shadow: var(--e-shadow-lg);
  }

  .fc-popover-header {
    background: var(--e-color-bg);
  }

  .fc-list-day-cushion {
    background: var(--e-color-bg);
    font-weight: var(--e-font-weight-semibold);
  }

  .fc-list-event-time {
    color: var(--e-color-text-secondary);
    font-variant-numeric: tabular-nums;
  }

  .fc-list-empty {
    background: transparent;
    color: var(--e-color-text-secondary);
  }

  .fc-highlight {
    background: var(--e-color-primary-subtle);
  }
}

// ---- Eventos: barra no tom (fundo suave + filete à esquerda), texto sempre na cor do texto ----
.e-calendar__body :deep(.e-calendar__event) {
  cursor: pointer;

  &:focus-visible {
    outline: 2px solid var(--e-color-primary-border);
    outline-offset: 1px;
  }
}

.e-calendar__body :deep(.fc-daygrid-event.e-calendar__event),
.e-calendar__body :deep(.fc-timegrid-event.e-calendar__event) {
  margin-bottom: 2px;
  padding: 1px var(--e-space-1);
  border: 0;
  border-left: 3px solid var(--e-calendar-tone);
  border-radius: var(--e-radius-sm);
  background: var(--e-calendar-tone-subtle);
  box-shadow: none;
  font-weight: var(--e-font-weight-medium);

  .fc-event-main,
  .fc-event-time,
  .fc-event-title {
    color: var(--e-color-text);
  }

  .fc-event-time {
    font-variant-numeric: tabular-nums;
    font-weight: var(--e-font-weight-regular);
  }

  &:hover {
    filter: brightness(0.97);
  }
}

// Pendente: só o contorno tracejado (sem preenchimento) — o "pending" também vai no título.
.e-calendar__body :deep(.fc-daygrid-event.e-calendar__event--pending),
.e-calendar__body :deep(.fc-timegrid-event.e-calendar__event--pending) {
  border: 1px dashed var(--e-calendar-tone);
  border-left-width: 3px;
  background: var(--e-color-surface);
}

.e-calendar__body :deep(.fc-list-event.e-calendar__event--pending .fc-list-event-dot) {
  background: transparent;
  border-style: dashed;
}

.e-calendar__body :deep(.fc-list-event-dot) {
  border-color: var(--e-calendar-tone);
}

// Dia inteiro pintado (ex. feriado) — atrás de tudo, no tom bem suave.
.e-calendar__body :deep(.e-calendar__day-fill) {
  background: var(--e-calendar-tone-subtle);
  opacity: 1;
}

@each $tone in primary, secondary, success, warning, danger, info {
  .e-calendar__body :deep(.e-calendar__event--#{$tone}),
  .e-calendar__body :deep(.e-calendar__day-fill--#{$tone}) {
    --e-calendar-tone: var(--e-color-#{$tone});
    --e-calendar-tone-subtle: var(--e-color-#{$tone}-subtle);
  }
}

@media (prefers-reduced-motion: reduce) {
  .e-calendar__body {
    transition: none;
  }
}
</style>
