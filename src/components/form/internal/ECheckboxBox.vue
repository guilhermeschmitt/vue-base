<script setup>
// Peça interna, não registrada globalmente — só o quadrado visual do
// checkbox (o <input> real fica escondido, ver ECheckbox/ECheckboxGroup).
import EIcon from '../../icon/EIcon.vue';

defineProps({
  checked: {
    type: Boolean,
    default: false,
  },
  disabled: {
    type: Boolean,
    default: false,
  },
});
</script>

<template>
  <span
    class="e-checkbox-box"
    :class="{ 'e-checkbox-box--checked': checked, 'e-checkbox-box--disabled': disabled }"
  >
    <EIcon v-if="checked" icon="check" size="small" class="e-checkbox-box__icon" />
  </span>
</template>

<style lang="scss" scoped>
.e-checkbox-box {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;
  width: 20px;
  height: 20px;
  border: 1px solid var(--e-color-border);
  border-radius: var(--e-radius-sm);
  background: var(--e-color-surface);
  transition:
    background var(--e-transition-fast),
    border-color var(--e-transition-fast);
}

.e-checkbox-box__icon {
  color: var(--e-color-primary-contrast);
}

.e-checkbox-box--checked {
  background: var(--e-color-primary);
  border-color: var(--e-color-primary);
}

.e-checkbox-box--disabled {
  background: var(--e-color-surface-hover);
  border-color: var(--e-color-border);
}
</style>
