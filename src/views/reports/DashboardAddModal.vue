<script setup>
import { computed, ref, shallowRef, watch } from 'vue';
import { apiErrorMessage } from '../../utils/apiErrorMessage';
import EModal from '../../components/overlay/EModal.vue';
import ESelect from '../../components/form/ESelect.vue';
import ECallout from '../../components/panel/ECallout.vue';
import EButton from '../../components/button/EButton.vue';
import { reportOptions } from './dashboardScreen';

/** Escolhe o relatório (salvo ou padrão) de um bloco novo e emite `add` com ele. */
const props = defineProps({
  /** `ReportService` do produto. */
  service: {
    type: Object,
    required: true,
  },
});

const emit = defineEmits(['add']);

const visible = defineModel('visible', { type: Boolean, default: false });

const saved = shallowRef(null);
const chosen = ref(null);
const loading = ref(false);
const failure = ref('');
const error = ref('');
const options = computed(() => reportOptions(saved.value));

watch(visible, async (open) => {
  if (!open) return;
  chosen.value = null;
  error.value = '';
  failure.value = '';
  loading.value = true;
  try {
    saved.value = await props.service.getSaved();
  } catch (problem) {
    saved.value = null;
    failure.value = apiErrorMessage(problem, 'Could not load the reports. Try again.');
  } finally {
    loading.value = false;
  }
});

function confirm() {
  const option = options.value.find((item) => item.value === chosen.value);
  if (!option) {
    error.value = 'Choose a report.';
    return;
  }
  emit('add', option.report);
  visible.value = false;
}
</script>

<template>
  <EModal v-model:visible="visible" title="Add report" size="medium">
    <form class="dashboard-add" novalidate @submit.prevent="confirm">
      <ESelect
        id="dashboard-report"
        v-model="chosen"
        label="Report"
        filter
        required
        :options="options"
        :loading="loading"
        loading-label="Loading reports…"
        :error="error"
      />
      <ECallout v-if="failure" type="danger" role="alert">{{ failure }}</ECallout>
    </form>

    <template #footer>
      <EButton type="secondary" outlined label="Cancel" @click="visible = false" />
      <EButton label="Add" :disabled="loading" @click="confirm" />
    </template>
  </EModal>
</template>

<style scoped>
.dashboard-add {
  display: flex;
  flex-direction: column;
  gap: var(--e-space-4);
}
</style>
