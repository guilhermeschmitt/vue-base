<script setup>
import { computed } from 'vue';
import EIcon from '../icon/EIcon.vue';
import ETooltip from '../overlay/ETooltip.vue';
import EStatDelta from './internal/EStatDelta.vue';

/**
 * EStatStrip — vários indicadores lado a lado, sem caixa nem ícone em cada um (rótulo pequeno, número grande e a
 * variação ao lado). Pra um painel de números onde dez `EStatCard` iguais competiriam entre si; vai dentro de um
 * `ECard` (ou de qualquer superfície) e não desenha fundo próprio.
 *
 * Cada item: `{ key?, label, value, hint?, delta?, deltaSuffix?, deltaGood?, progress?, progressType? }`.
 * - `hint`: explicação do número — vira um ícone "i" ao lado do rótulo com a explicação num `ETooltip` (hover e
 *   foco pelo teclado; o leitor de tela lê pelo `aria-describedby`). Mantém a tela limpa sem perder a regra.
 * - `delta`/`deltaSuffix`/`deltaGood`: como no `EStatCard`. Contra o quê se compara vai em `delta-label` (um só pra
 *   faixa toda), lido só pelo leitor de tela — na tela, quem mostra o período é o filtro.
 * - `progress` (0–100): uma barra fina embaixo do número (ex.: % dentro da meta), decorativa — o número já diz o
 *   valor. `progressType`: `primary` (padrão), `success`, `warning`, `danger`, `info`.
 *
 * `columns`: quantos por linha (padrão 4); a faixa mede a própria largura (container query) e cai pra 2 e 1 coluna
 * quando fica estreita, então funciona igual numa coluna lateral ou na largura toda. `size="large"` aumenta os
 * números (ex.: o indicador principal de um dashboard).
 *
 * @example
 * <ECard>
 *   <EStatStrip
 *     delta-label="vs. previous 7 days"
 *     :items="[
 *       { key: 'issued', label: 'Issued', value: '171', delta: 7.5, deltaGood: 'none', hint: '24.4 per day' },
 *       { key: 'target', label: 'Within target', value: '67%', delta: -7.5, deltaSuffix: ' pp', progress: 67 },
 *     ]"
 *   />
 * </ECard>
 */
const props = defineProps({
  /** Indicadores (ver formato acima). */
  items: {
    type: Array,
    default: () => [],
  },

  /** Quantos indicadores por linha na largura cheia. */
  columns: {
    type: Number,
    default: 4,
  },

  /**
   * Tamanho dos números.
   * @values 'medium' | 'large'
   */
  size: {
    type: String,
    default: 'medium',
    validator: (value) => ['medium', 'large'].includes(value),
  },

  /** Com o que as variações se comparam (ex.: `"vs. previous 7 days"`) — só pro leitor de tela. */
  deltaLabel: {
    type: String,
    default: '',
  },
});

const style = computed(() => ({ '--e-stat-strip-columns': props.columns }));
const hasDelta = (item) => item.delta !== null && item.delta !== undefined;
const hasValue = (item) => item.value !== null && item.value !== undefined && item.value !== '';
const progressWidth = (item) => `${Math.min(100, Math.max(0, item.progress))}%`;
</script>

<template>
  <div class="e-stat-strip" :class="`e-stat-strip--${size}`" :style="style">
    <dl class="e-stat-strip__grid">
      <div v-for="(item, index) in items" :key="item.key ?? index" class="e-stat-strip__item">
        <dt class="e-stat-strip__label">
          <ETooltip v-if="item.hint" :text="item.hint" class="e-stat-strip__hint">
            <template #default="{ describedBy }">
              <span class="e-stat-strip__hint-trigger" tabindex="0" :aria-describedby="describedBy">
                {{ item.label }}
                <EIcon icon="info" size="small" class="e-stat-strip__hint-icon" aria-hidden="true" />
              </span>
            </template>
          </ETooltip>
          <template v-else>{{ item.label }}</template>
        </dt>
        <dd class="e-stat-strip__value">
          <span class="e-stat-strip__number">{{ hasValue(item) ? item.value : '—' }}</span>
          <EStatDelta
            v-if="hasDelta(item)"
            :delta="item.delta"
            :suffix="item.deltaSuffix ?? '%'"
            :good="item.deltaGood ?? 'up'"
            :label="deltaLabel"
            hide-label
          />
        </dd>
        <dd
          v-if="item.progress !== null && item.progress !== undefined"
          class="e-stat-strip__progress"
          aria-hidden="true"
        >
          <span
            class="e-stat-strip__progress-fill"
            :class="`e-stat-strip__progress-fill--${item.progressType || 'primary'}`"
            :style="{ width: progressWidth(item) }"
          />
        </dd>
      </div>
    </dl>
  </div>
</template>

<style lang="scss" scoped>
.e-stat-strip {
  container-type: inline-size;
  min-width: 0;
}

.e-stat-strip__grid {
  display: grid;
  grid-template-columns: repeat(var(--e-stat-strip-columns), minmax(0, 1fr));
  gap: var(--e-space-5) var(--e-space-6);
  margin: 0;
}

@container (max-width: 36rem) {
  .e-stat-strip__grid {
    grid-template-columns: repeat(min(var(--e-stat-strip-columns), 2), minmax(0, 1fr));
  }
}

@container (max-width: 16rem) {
  .e-stat-strip__grid {
    grid-template-columns: minmax(0, 1fr);
  }
}

.e-stat-strip__item {
  display: flex;
  flex-direction: column;
  gap: var(--e-space-1);
  min-width: 0;
}

.e-stat-strip__label {
  font-size: var(--e-font-size-sm);
  font-weight: var(--e-font-weight-medium);
  color: var(--e-color-text-secondary);
}

.e-stat-strip__hint {
  display: inline-block;
}

.e-stat-strip__hint-trigger {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  border-radius: var(--e-radius-sm);
  cursor: help;

  &:hover .e-stat-strip__hint-icon {
    color: var(--e-color-text);
  }

  &:focus-visible {
    outline: 2px solid var(--e-color-primary);
    outline-offset: 2px;
  }
}

.e-stat-strip__hint-icon {
  font-size: 0.875rem;
  color: var(--e-color-text-secondary);
  transition: color var(--e-transition-fast);
}

.e-stat-strip__value {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: var(--e-space-1) var(--e-space-2);
  margin: 0;
}

.e-stat-strip__number {
  font-family: var(--e-font-family-heading);
  font-size: var(--e-font-size-2xl);
  font-weight: var(--e-font-weight-semibold);
  font-variant-numeric: tabular-nums;
  line-height: 1.15;
  color: var(--e-color-text);
  white-space: nowrap;
}

.e-stat-strip--large .e-stat-strip__number {
  font-size: var(--e-font-size-4xl);
  letter-spacing: -0.01em;
}

.e-stat-strip__progress {
  position: relative;
  height: 6px;
  margin: var(--e-space-1) 0 0;
  overflow: hidden;
  background: var(--e-color-surface-hover);
  border-radius: var(--e-radius-full);
}

.e-stat-strip__progress-fill {
  position: absolute;
  inset: 0 auto 0 0;
  border-radius: inherit;
  background: var(--e-color-primary);

  &--success {
    background: var(--e-color-success);
  }

  &--warning {
    background: var(--e-color-warning);
  }

  &--danger {
    background: var(--e-color-danger);
  }

  &--info {
    background: var(--e-color-info);
  }
}
</style>
