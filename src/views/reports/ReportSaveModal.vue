<script setup>
import { reactive, ref, watch } from 'vue';
import * as yup from 'yup';
import '../../utils/yupExtensions';
import { apiErrorMessage } from '../../utils/apiErrorMessage';
import { useValidation } from '../../composables/validation';
import EModal from '../../components/overlay/EModal.vue';
import EInputText from '../../components/form/EInputText.vue';
import ETextArea from '../../components/form/ETextArea.vue';
import ECallout from '../../components/panel/ECallout.vue';
import EButton from '../../components/button/EButton.vue';

/**
 * Nome e descrição na hora de gravar um relatório. `submit({ name, description })` grava; rejeitando, a mensagem da
 * API aparece no modal.
 */
const props = defineProps({
  name: {
    type: String,
    default: '',
  },
  description: {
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
const DESCRIPTION_MAX = 500;

const form = reactive({ name: '', description: '' });
const saving = ref(false);
const failure = ref('');

const schema = yup.object({
  name: yup
    .string()
    .trim()
    .required('Give the report a name.')
    .max(NAME_MAX, `Keep the name under ${NAME_MAX} characters.`),
  description: yup.string().max(DESCRIPTION_MAX, `Keep the description under ${DESCRIPTION_MAX} characters.`),
});
const { validate, errors, clearErrors } = useValidation({ schema, data: form });

watch(visible, (open) => {
  if (!open) return;
  clearErrors();
  failure.value = '';
  form.name = props.name;
  form.description = props.description;
});

async function confirm() {
  if (saving.value || !(await validate())) return;
  saving.value = true;
  failure.value = '';
  try {
    await props.submit({ name: form.name.trim(), description: form.description.trim() });
    visible.value = false;
  } catch (error) {
    failure.value = apiErrorMessage(error, 'Could not save the report. Try again.');
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <EModal v-model:visible="visible" title="Save report" size="medium">
    <form class="report-save" novalidate @submit.prevent="confirm">
      <EInputText id="report-name" v-model="form.name" label="Name" required :error="errors.name" />
      <ETextArea id="report-description" v-model="form.description" label="Description" :error="errors.description" />
      <ECallout v-if="failure" type="danger" role="alert">{{ failure }}</ECallout>
    </form>

    <template #footer>
      <EButton type="secondary" outlined label="Cancel" :disabled="saving" @click="visible = false" />
      <EButton label="Save" :loading="saving" loading-label="Saving…" @click="confirm" />
    </template>
  </EModal>
</template>

<style scoped>
.report-save {
  display: flex;
  flex-direction: column;
  gap: var(--e-space-4);
}
</style>
