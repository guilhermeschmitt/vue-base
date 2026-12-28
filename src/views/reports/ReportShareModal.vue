<script setup>
import { computed, reactive, ref, watch } from 'vue';
import { apiErrorMessage } from '../../utils/apiErrorMessage';
import { useToast } from '../../composables/toast';
import EModal from '../../components/overlay/EModal.vue';
import ERadioButtonGroup from '../../components/form/ERadioButtonGroup.vue';
import ESelect from '../../components/form/ESelect.vue';
import ECallout from '../../components/panel/ECallout.vue';
import EButton from '../../components/button/EButton.vue';

/**
 * Quem vê um relatório (ou dashboard) do usuário: pessoas escolhidas (`PRIVATE` + `sharedWith`) ou a empresa toda
 * (`COMPANY`, só quem o catálogo diz que pode publicar). No relatório, grava a consulta já salva — o que está no
 * montador sem salvar não vai junto. Emite `shared` com o item atualizado.
 */
const props = defineProps({
  /** `ReportService` do produto. */
  service: {
    type: Object,
    required: true,
  },
  /** Relatório salvo (`canEdit`). */
  report: {
    type: Object,
    default: null,
  },
  canPublish: {
    type: Boolean,
    default: false,
  },
  /** O que se compartilha, nos textos: `report` ou `dashboard`. */
  noun: {
    type: String,
    default: 'report',
  },
  /** `({ visibility, sharedWith }) => atualizado`; sem ele, grava o relatório salvo pelo `service`. */
  submit: {
    type: Function,
    default: null,
  },
});

const emit = defineEmits(['shared']);

const visible = defineModel('visible', { type: Boolean, default: false });

const toast = useToast();

const form = reactive({ visibility: 'PRIVATE', sharedWith: [] });
const people = ref([]);
const loading = ref(false);
const saving = ref(false);
const failure = ref('');

// Quem já não pode publicar continua vendo "Everyone" no que está publicado, para poder tirar.
const visibilities = computed(() => [
  { value: 'PRIVATE', label: 'Only me and the people I choose' },
  ...(props.canPublish || props.report?.visibility === 'COMPANY'
    ? [{ value: 'COMPANY', label: 'Everyone at the company' }]
    : []),
]);
const options = computed(() => people.value.map((person) => ({ label: person.name, value: person.id })));

watch(visible, async (open) => {
  if (!open || !props.report) return;
  failure.value = '';
  form.visibility = props.report.visibility;
  form.sharedWith = [...(props.report.sharedWith ?? [])];
  loading.value = true;
  try {
    people.value = (await props.service.getShareOptions()) ?? [];
  } catch (error) {
    people.value = [];
    failure.value = apiErrorMessage(error, 'Could not load the people of your team. Try again.');
  } finally {
    loading.value = false;
  }
});

async function confirm() {
  if (saving.value) return;
  saving.value = true;
  failure.value = '';
  const { id, name, description, definition } = props.report;
  const access = { visibility: form.visibility, sharedWith: form.sharedWith };
  try {
    const saved = props.submit
      ? await props.submit(access)
      : await props.service.updateReport(id, { name, description, definition, ...access });
    visible.value = false;
    toast.success(`Access to "${name}" updated.`, 'Sharing saved');
    emit('shared', saved);
  } catch (error) {
    failure.value = apiErrorMessage(error, `Could not share the ${props.noun}. Try again.`);
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <EModal v-model:visible="visible" :title="`Share ${noun}`" size="medium">
    <form class="report-share" novalidate @submit.prevent="confirm">
      <p v-if="noun === 'dashboard'" class="report-share__summary">
        Whoever can see "{{ report?.name }}" runs each report with their own access to the data. Sharing the dashboard
        doesn't share its reports: people who can't see one find the block closed. Only you can change it.
      </p>
      <p v-else class="report-share__summary">
        Whoever can see "{{ report?.name }}" runs it with their own access to the data. Only you can change it.
      </p>
      <ERadioButtonGroup
        id="report-visibility"
        v-model="form.visibility"
        label="Who can see it"
        :options="visibilities"
      />
      <ESelect
        v-if="form.visibility === 'PRIVATE'"
        id="report-shared-with"
        v-model="form.sharedWith"
        label="People"
        multiple
        filter
        :options="options"
        :loading="loading"
        loading-label="Loading people…"
        placeholder="Nobody else"
      />
      <ECallout v-if="failure" type="danger" role="alert">{{ failure }}</ECallout>
    </form>

    <template #footer>
      <EButton type="secondary" outlined label="Cancel" :disabled="saving" @click="visible = false" />
      <EButton label="Save sharing" :disabled="loading" :loading="saving" loading-label="Saving…" @click="confirm" />
    </template>
  </EModal>
</template>

<style scoped>
.report-share {
  display: flex;
  flex-direction: column;
  gap: var(--e-space-4);
}

.report-share__summary {
  margin: 0;
  color: var(--e-color-text-secondary);
  overflow-wrap: anywhere;
}
</style>
