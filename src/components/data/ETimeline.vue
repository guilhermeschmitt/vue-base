<script setup>
import { computed } from 'vue';
import EIcon from '../icon/EIcon.vue';
import {
  formatRelativeDay,
  parseApiDate,
  timeFormatter,
  toIsoDate,
  toIsoDateTime,
} from '../../utils/dateTimeFormatter';

/**
 * ETimeline — linha do tempo vertical: cada item tem horário à esquerda, um marcador (ícone num círculo, na cor
 * do `tone`) sobre um trilho contínuo e o conteúdo livre à direita (slot default). Itens de dias diferentes vão em
 * grupos com cabeçalho ("Today", "Yesterday", "Monday, September 28" — `formatRelativeDay`). A ordem é a de
 * `items` (quem usa decide cronológica ou inversa); o agrupamento junta itens **seguidos** do mesmo dia.
 *
 * Semântica: cada dia é uma `<section>` com cabeçalho (`heading-level`, padrão `h3`) e uma `<ol>`; o horário é
 * um `<time datetime>`. O marcador é decorativo (`aria-hidden`) — o conteúdo precisa dizer o que aconteceu.
 *
 * @example
 * <ETimeline :items="items" label="Task history">
 *   <template #default="{ item }">{{ item.text }}</template>
 * </ETimeline>
 */
const props = defineProps({
  /** `{ key, at, icon?, tone? }[]` — `at` aceita o valor cru da API (`Instant`, `LocalDateTime`) ou `Date`. */
  items: {
    type: Array,
    default: () => [],
  },

  /** Agrupa por dia, com cabeçalho. Desligado, é uma lista só (o horário continua sem a data). */
  groupByDay: {
    type: Boolean,
    default: true,
  },

  /** Nível do cabeçalho de cada dia (2–6), pra encaixar na hierarquia da página. */
  headingLevel: {
    type: Number,
    default: 3,
    validator: (value) => value >= 2 && value <= 6,
  },

  /** Nome acessível da linha do tempo inteira. */
  label: {
    type: String,
    default: '',
  },

  /** "Hoje" de referência pros cabeçalhos (stories/testes); padrão, o relógio do navegador. */
  today: {
    type: Date,
    default: null,
  },
});

const TONES = ['neutral', 'primary', 'success', 'warning', 'danger', 'info'];

const groups = computed(() => {
  const today = props.today || new Date();
  const result = [];
  for (const item of props.items) {
    const date = parseApiDate(item.at);
    const day = props.groupByDay && date ? toIsoDate(date) : 'all';
    let group = result[result.length - 1];
    if (!group || group.day !== day) {
      group = { day, heading: props.groupByDay && date ? formatRelativeDay(date, today) : '', items: [] };
      result.push(group);
    }
    group.items.push({ item, date, tone: TONES.includes(item.tone) ? item.tone : 'neutral' });
  }
  return result;
});
</script>

<template>
  <div class="e-timeline" role="group" :aria-label="label || undefined">
    <section v-for="group in groups" :key="group.day" class="e-timeline__day">
      <component :is="`h${headingLevel}`" v-if="group.heading" class="e-timeline__heading">
        <time :datetime="group.day">{{ group.heading }}</time>
      </component>
      <ol class="e-timeline__list">
        <li
          v-for="{ item, date, tone } in group.items"
          :key="item.key"
          class="e-timeline__item"
          :class="`e-timeline__item--${tone}`"
        >
          <span class="e-timeline__time">
            <slot name="time" :item="item">
              <time v-if="date" :datetime="toIsoDateTime(date)">{{ timeFormatter(date, '') }}</time>
            </slot>
          </span>
          <span class="e-timeline__marker" aria-hidden="true">
            <EIcon :icon="item.icon || 'circle'" size="small" />
          </span>
          <div class="e-timeline__content">
            <slot :item="item" />
          </div>
        </li>
      </ol>
    </section>
  </div>
</template>

<style lang="scss" scoped>
.e-timeline {
  --e-timeline-time: 3rem;
  --e-timeline-marker: 28px;

  display: flex;
  flex-direction: column;
  gap: var(--e-space-6);
}

.e-timeline__heading {
  margin: 0 0 var(--e-space-3);
  font-size: var(--e-font-size-sm);
  font-weight: var(--e-font-weight-semibold, 600);
  color: var(--e-color-text);
  text-wrap: balance;
}

.e-timeline__list {
  margin: 0;
  padding: 0;
  list-style: none;
}

.e-timeline__item {
  position: relative;
  display: grid;
  grid-template-columns: var(--e-timeline-time) var(--e-timeline-marker) minmax(0, 1fr);
  column-gap: var(--e-space-3);
  padding-bottom: var(--e-space-5);

  // Trilho: do centro do marcador até o próximo item (o último não continua).
  &:not(:last-child)::before {
    content: '';
    position: absolute;
    top: var(--e-timeline-marker);
    bottom: 0;
    left: calc(var(--e-timeline-time) + var(--e-space-3) + var(--e-timeline-marker) / 2 - 1px);
    width: 2px;
    background: var(--e-color-border);
  }

  &:last-child {
    padding-bottom: 0;
  }
}

.e-timeline__time {
  padding-top: 5px;
  font-size: var(--e-font-size-xs);
  font-variant-numeric: tabular-nums;
  line-height: 18px;
  color: var(--e-color-text-secondary);
  text-align: right;
  white-space: nowrap;
}

.e-timeline__marker {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--e-timeline-marker);
  height: var(--e-timeline-marker);
  border-radius: var(--e-radius-full);
  background: var(--e-timeline-tone-subtle);
  color: var(--e-timeline-tone);
  box-shadow: 0 0 0 3px var(--e-color-surface);
}

.e-timeline__content {
  min-width: 0;
  padding-top: 3px;
}

// Tela estreita: o horário sobe pra cima do conteúdo e a coluna dele some (sobra largura pro texto).
@media (max-width: 480px) {
  .e-timeline__item {
    grid-template-columns: var(--e-timeline-marker) minmax(0, 1fr);

    &:not(:last-child)::before {
      left: calc(var(--e-timeline-marker) / 2 - 1px);
    }
  }

  .e-timeline__marker {
    grid-column: 1;
    grid-row: 1 / span 2;
  }

  .e-timeline__time {
    grid-column: 2;
    grid-row: 1;
    text-align: left;
  }

  .e-timeline__content {
    grid-column: 2;
    grid-row: 2;
    padding-top: 0;
  }
}

.e-timeline__item--neutral {
  --e-timeline-tone: var(--e-color-text-secondary);
  --e-timeline-tone-subtle: var(--e-color-surface-hover);
}

@each $tone in primary, success, warning, danger, info {
  .e-timeline__item--#{$tone} {
    --e-timeline-tone: var(--e-color-#{$tone});
    --e-timeline-tone-subtle: var(--e-color-#{$tone}-subtle);
  }
}
</style>
