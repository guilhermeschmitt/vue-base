<script setup>
import { computed, ref } from 'vue';
import Core from '../../Core';
import { useAppInfo } from '../../composables/appInfo';
import { useToast } from '../../composables/toast';
import ECard from '../../components/panel/ECard.vue';
import ECallout from '../../components/panel/ECallout.vue';
import EButton from '../../components/button/EButton.vue';
import EInputText from '../../components/form/EInputText.vue';
import EInputDocument from '../../components/form/EInputDocument.vue';
import { apiErrorMessage } from '../../utils/apiErrorMessage';
import { isValidCPF } from '../../utils/documentValidator';

/**
 * ProfileCompletion — o que falta no cadastro da própria pessoa (`appInfo.user.pending`), na aba "Profile" das
 * configurações. Só os campos vazios são editáveis. Some quando não falta nada (ou quando o back-end não informa).
 */
const { appInfo } = useAppInfo();
const toast = useToast();

const pending = computed(() => appInfo.user?.pending ?? []);
const form = ref({ document: '', email: '' });
const errors = ref({});
const saving = ref(false);

function validate() {
  const found = {};
  const { document, email } = form.value;
  if (document && !isValidCPF(document)) found.document = 'Invalid CPF.';
  if (email && !/^\S+@\S+\.\S+$/.test(email)) found.email = 'Invalid e-mail.';
  errors.value = found;
  return !Object.keys(found).length;
}

const filled = computed(() => pending.value.some((field) => form.value[field]));

async function save() {
  if (!validate()) return;

  saving.value = true;
  try {
    await Core.auth.completeProfile({
      name: appInfo.user.name,
      document: form.value.document || appInfo.user.document,
      email: form.value.email || appInfo.user.email,
    });
    toast.success('Your details were saved.');
  } catch (error) {
    toast.error(apiErrorMessage(error, 'Could not save your details.'));
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <ECard v-if="pending.length">
    <form class="profile-completion" novalidate @submit.prevent="save">
      <ECallout type="warning">Complete your registration. Once saved, these details can't be changed here.</ECallout>
      <EInputDocument
        v-if="pending.includes('document')"
        id="profile-document"
        v-model="form.document"
        label="CPF"
        :error="errors.document"
        unmask
      />
      <EInputText
        v-if="pending.includes('email')"
        id="profile-email"
        v-model="form.email"
        label="E-mail"
        type="email"
        maxlength="255"
        :error="errors.email"
      />
      <EButton type="primary" native-type="submit" label="Save details" :disabled="!filled || saving" />
    </form>
  </ECard>
</template>

<style lang="scss" scoped>
.profile-completion {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--e-space-4);
  max-width: 420px;

  > * {
    align-self: stretch;
  }

  > button {
    align-self: flex-start;
  }
}
</style>
