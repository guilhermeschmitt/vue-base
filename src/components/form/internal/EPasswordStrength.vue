<script setup>
import { computed } from 'vue';
import EIcon from '../../icon/EIcon.vue';
import { passwordStrength } from '../../../utils/passwordRules';

/**
 * Card de força da senha usado pelo `EInputPassword` com `strength` (no popover): rótulo (Too weak → Strong),
 * barra e as regras do `yup.string().password()` (`utils/passwordRules.js`), cada uma marcada atendida ou não.
 */
const props = defineProps({
  value: {
    type: String,
    default: '',
  },
});

const strength = computed(() => passwordStrength(props.value));
</script>

<template>
  <div class="e-password-strength" :class="`e-password-strength--${strength.tone}`" aria-live="polite">
    <div class="e-password-strength__header">
      <span class="e-password-strength__title">
        <EIcon icon="shield" size="small" aria-hidden="true" />
        Password strength
      </span>
      <span class="e-password-strength__label">{{ strength.label }}</span>
    </div>

    <div
      class="e-password-strength__bar"
      role="progressbar"
      aria-label="Password strength"
      :aria-valuenow="strength.met"
      aria-valuemin="0"
      :aria-valuemax="strength.total"
      :aria-valuetext="strength.label"
    >
      <div class="e-password-strength__fill" :style="{ width: `${(strength.met / strength.total) * 100}%` }" />
    </div>

    <ul class="e-password-strength__list">
      <li
        v-for="requirement in strength.requirements"
        :key="requirement.key"
        class="e-password-strength__item"
        :class="{ 'e-password-strength__item--met': requirement.met }"
      >
        <EIcon
          :icon="requirement.met ? 'check' : 'close'"
          size="small"
          class="e-password-strength__icon"
          aria-hidden="true"
        />
        <span class="e-password-strength__sr">{{ requirement.met ? 'Met: ' : 'Not met: ' }}</span>
        <span>{{ requirement.label }}</span>
      </li>
    </ul>
  </div>
</template>

<style lang="scss" scoped>
.e-password-strength {
  --e-password-strength-tone: var(--e-color-danger);
  display: flex;
  flex-direction: column;
  gap: var(--e-space-3);

  &--success {
    --e-password-strength-tone: var(--e-color-success);
  }
}

.e-password-strength__header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--e-space-2);
}

.e-password-strength__title {
  display: inline-flex;
  align-items: center;
  gap: var(--e-space-2);
  font-weight: var(--e-font-weight-semibold);
  white-space: nowrap;
}

.e-password-strength__label {
  padding: 2px var(--e-space-2);
  border-radius: 999px;
  background: color-mix(in srgb, var(--e-password-strength-tone) 14%, transparent);
  color: var(--e-password-strength-tone);
  font-size: var(--e-font-size-xs);
  font-weight: var(--e-font-weight-semibold);
  white-space: nowrap;
}

.e-password-strength__bar {
  height: 4px;
  border-radius: 999px;
  background: var(--e-color-surface-hover);
  overflow: hidden;
}

.e-password-strength__fill {
  height: 100%;
  background: var(--e-password-strength-tone);
  transition: width var(--e-transition-fast);
}

.e-password-strength__list {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
  font-size: var(--e-font-size-sm);
}

.e-password-strength__item {
  display: flex;
  align-items: center;
  gap: var(--e-space-2);
  min-width: 0;
  color: var(--e-color-text-secondary);
  overflow-wrap: break-word;

  &--met {
    color: var(--e-color-text);
  }
}

.e-password-strength__icon {
  flex-shrink: 0;
  color: var(--e-color-danger);

  .e-password-strength__item--met & {
    color: var(--e-color-success);
  }
}

.e-password-strength__sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

@media (prefers-reduced-motion: reduce) {
  .e-password-strength__fill {
    transition: none;
  }
}
</style>
