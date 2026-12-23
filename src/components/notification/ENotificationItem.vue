<script setup>
import { computed } from 'vue';
import { RouterLink } from 'vue-router';
import EIcon from '../icon/EIcon.vue';
import { NOTIFICATION_CATEGORIES } from '../../composables/notifications';
import { formatTimeAgo, toIsoDateTime } from '../../utils/dateTimeFormatter';

/**
 * ENotificationItem — uma notificação da caixa (painel do sino e tela de todas): ícone da categoria, título, texto e,
 * embaixo, quando foi, de qual sistema e a ação. Com ação (`actionPath`), a linha inteira é um link pra ela; sem ação,
 * só informa. `fresh` = nova pra quem está vendo agora (destaque + "New" pro leitor de tela) — quem decide é quem
 * lista: a caixa marca como lida assim que aparece, então o destaque vale pra essa visita.
 *
 * @example
 * <ENotificationItem :notification="item" :fresh="freshIds.has(item.id)" @open="close" />
 */
const props = defineProps({
  /** `{ id, title, body, category, productLabel, actionLabel, actionPath, occurredAt }` (API da caixa). */
  notification: {
    type: Object,
    required: true,
  },
  /** Nova nesta visita: destacada. */
  fresh: {
    type: Boolean,
    default: false,
  },
});

/** Clicou na ação (o painel do sino fecha). */
const emit = defineEmits(['open']);

const category = computed(
  () => NOTIFICATION_CATEGORIES[props.notification.category] ?? { icon: 'notifications', tone: 'primary' },
);
const hasAction = computed(() => !!props.notification.actionPath);
</script>

<template>
  <li class="e-notification" :class="{ 'e-notification--fresh': props.fresh }">
    <component
      :is="hasAction ? RouterLink : 'div'"
      v-bind="hasAction ? { to: props.notification.actionPath } : {}"
      class="e-notification__row"
      @click="hasAction && emit('open')"
    >
      <span class="e-notification__icon" :class="`e-notification__icon--${category.tone}`" aria-hidden="true">
        <EIcon :icon="category.icon" size="small" />
      </span>
      <span class="e-notification__content">
        <span class="e-notification__title">
          <span v-if="props.fresh" class="e-notification__sr">New: </span>{{ props.notification.title }}
        </span>
        <span v-if="props.notification.body" class="e-notification__body">{{ props.notification.body }}</span>
        <span class="e-notification__meta">
          <time :datetime="toIsoDateTime(props.notification.occurredAt)">{{
            formatTimeAgo(props.notification.occurredAt)
          }}</time>
          <span>{{ props.notification.productLabel }}</span>
          <span v-if="hasAction" class="e-notification__action">{{ props.notification.actionLabel }}</span>
        </span>
      </span>
      <span v-if="props.fresh" class="e-notification__dot" aria-hidden="true" />
    </component>
  </li>
</template>

<style scoped>
.e-notification {
  list-style: none;
}

.e-notification__row {
  position: relative;
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  gap: var(--e-space-3);
  padding: var(--e-space-3) var(--e-space-4);
  color: var(--e-color-text);
  text-decoration: none;
  transition: background var(--e-transition-fast);
}

a.e-notification__row:hover {
  background: var(--e-color-surface-hover);
}

a.e-notification__row:focus-visible {
  outline: 2px solid var(--e-color-primary);
  outline-offset: -2px;
}

/* Nova nesta visita: fundo levemente tingido e um filete à esquerda (o ponto à direita repete pra quem não vê cor). */
.e-notification--fresh .e-notification__row {
  background: color-mix(in srgb, var(--e-color-primary) 7%, transparent);
}

.e-notification--fresh .e-notification__row::before {
  content: '';
  position: absolute;
  inset: 0 auto 0 0;
  width: 3px;
  background: var(--e-color-primary);
}

.e-notification__icon {
  display: grid;
  place-items: center;
  width: 2rem;
  height: 2rem;
  border-radius: var(--e-radius-full);
}

.e-notification__icon--primary {
  background: var(--e-color-primary-subtle);
  color: var(--e-color-primary);
}

.e-notification__icon--warning {
  background: var(--e-color-warning-subtle);
  color: var(--e-color-warning);
}

.e-notification__icon--danger {
  background: var(--e-color-danger-subtle);
  color: var(--e-color-danger);
}

.e-notification__content {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.e-notification__title {
  font-size: var(--e-font-size-sm);
  line-height: 1.35;
  overflow-wrap: anywhere;
}

.e-notification--fresh .e-notification__title {
  font-weight: var(--e-font-weight-semibold);
}

.e-notification__body {
  display: -webkit-box;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  color: var(--e-color-text-secondary);
  font-size: var(--e-font-size-sm);
  line-height: 1.4;
  overflow-wrap: anywhere;
}

.e-notification__meta {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0 var(--e-space-3);
  margin-top: 2px;
  color: var(--e-color-text-secondary);
  font-size: var(--e-font-size-xs);
}

.e-notification__action {
  margin-left: auto;
  color: var(--e-color-primary);
  font-weight: var(--e-font-weight-semibold);
}

.e-notification__dot {
  width: 0.5rem;
  height: 0.5rem;
  margin-top: 0.375rem;
  border-radius: var(--e-radius-full);
  background: var(--e-color-primary);
}

.e-notification__sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}
</style>
