<script setup>
import { ref, watch } from 'vue';
import { apiErrorMessage } from '../../utils/apiErrorMessage';
import EModal from '../../components/overlay/EModal.vue';
import EInputText from '../../components/form/EInputText.vue';
import ECallout from '../../components/panel/ECallout.vue';
import EButton from '../../components/button/EButton.vue';

/** Nome de uma dashboard, nova ou renomeada. `submit(name)` grava; rejeitando, a mensagem da API aparece aqui. */
const props = defineProps({
  title: {
    type: String,
    required: true,
  },
  name: {
    type: String,
    default: '',
  },
  submit: {
    type: Function,
    required: true,
  },
});

const visible = defineModel('visible', { type: Boolean, default: false });

const NAME_MAX = 100;
const value = ref('');
const error = ref('');
const failure = ref('');
const saving = ref(false);

watch(visible, (open) => {
  if (!open) return;
  value.value = props.name;
  error.value = '';
  failure.value = '';
});

async function confirm() {
  if (saving.value) return;
  const name = value.value.trim();
  error.value = !name ? 'Give the dashboard a name.' : '';
  if (name.length > NAME_MAX) error.value = `Keep the name under ${NAME_MAX} characters.`;
  if (error.value) return;
  saving.value = true;
  failure.value = '';
  try {
    await props.submit(name);
    visible.value = false;
  } catch (problem) {
    failure.value = apiErrorMessage(problem, 'Could not save the dashboard. Try again.');
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <EModal v-model:visible="visible" :title="title" size="medium">
    <form class="dashboard-name" novalidate @submit.prevent="confirm">
      <EInputText id="dashboard-name" v-model="value" label="Name" required :error="error" />
      <ECallout v-if="failure" type="danger" role="alert">{{ failure }}</ECallout>
    </form>

    <template #footer>
      <EButton type="secondary" outlined label="Cancel" :disabled="saving" @click="visible = false" />
      <EButton label="Save" :loading="saving" loading-label="Saving…" @click="confirm" />
    </template>
  </EModal>
</template>

<style scoped>
.dashboard-name {
  display: flex;
  flex-direction: column;
  gap: var(--e-space-4);
}
</style>
