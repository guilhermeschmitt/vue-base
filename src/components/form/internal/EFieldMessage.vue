<script setup>
// Peça interna, não registrada globalmente (não faz parte de form/index.js)
// — mensagem de erro/ajuda compartilhada por ECheckbox, ECheckboxGroup e
// ERadioButtonGroup, já que nenhum deles usa o EInputWrapper (que tem sua
// própria versão inline dessa mesma lógica).
import { computed } from 'vue';

const props = defineProps({
  id: {
    type: String,
    default: undefined,
  },
  error: {
    type: String,
    default: '',
  },
  help: {
    type: String,
    default: '',
  },
  disabled: {
    type: Boolean,
    default: false,
  },
});

const showError = computed(() => !!props.error && !props.disabled);
const showHelp = computed(() => !showError.value && !!props.help);
const messageId = computed(() => (props.id && (showError.value || showHelp.value) ? `${props.id}-message` : undefined));

defineExpose({ messageId });
</script>

<template>
  <p v-if="showError" :id="messageId" class="e-field-message e-field-message--error">{{ error }}</p>
  <p v-else-if="showHelp" :id="messageId" class="e-field-message e-field-message--help">{{ help }}</p>
</template>

<style lang="scss" scoped>
.e-field-message {
  margin: var(--e-space-1) 0 0;
  font-size: var(--e-font-size-xs);
  line-height: var(--e-line-height-normal);
}

.e-field-message--help {
  color: var(--e-color-text-secondary);
}

.e-field-message--error {
  color: var(--e-color-danger);
}
</style>
