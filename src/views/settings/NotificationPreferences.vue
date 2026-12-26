<script setup>
import { computed, onMounted, ref } from 'vue';
import { useAppInfo } from '../../composables/appInfo';
import { useToast } from '../../composables/toast';
import NotificationPreferenceService from '../../services/NotificationPreferenceService';
import { visiblePreferences } from '../../utils/notificationPreferences';
import ECard from '../../components/panel/ECard.vue';
import EEmptyState from '../../components/panel/EEmptyState.vue';
import ETable from '../../components/data/ETable.vue';
import ECheckbox from '../../components/form/ECheckbox.vue';
import EButton from '../../components/button/EButton.vue';

/**
 * NotificationPreferences — aba "Notifications" da área da conta: canais (sino e e-mail) por categoria, só as
 * dos produtos da pessoa. Grava só o que mudou.
 */
const service = new NotificationPreferenceService();
const { appInfo } = useAppInfo();
const toast = useToast();

const headers = [
  { label: 'Category', field: 'categoryLabel', sortable: false },
  { label: 'In app', field: 'inbox', sortable: false },
  { label: 'Email', field: 'email', sortable: false },
];

const saved = ref([]);
const draft = ref([]);
const loading = ref(true);
const failed = ref(false);
const saving = ref(false);

const rows = computed(() => visiblePreferences(draft.value, appInfo.user?.products));
const changed = computed(() =>
  rows.value.filter((row) => {
    const before = saved.value.find((item) => item.category === row.category);
    return row.inbox !== before.inbox || row.email !== before.email;
  }),
);
const isMissingChannel = (row) => row.requiresChannel && !row.inbox && !row.email;
const invalid = computed(() => rows.value.some(isMissingChannel));

function apply(preferences) {
  saved.value = preferences;
  draft.value = preferences.map((item) => ({ ...item }));
}

async function load() {
  loading.value = true;
  failed.value = false;
  try {
    apply(await service.load());
  } catch {
    failed.value = true;
  } finally {
    loading.value = false;
  }
}

async function save() {
  saving.value = true;
  try {
    apply(await service.save(changed.value.map(({ category, inbox, email }) => ({ category, inbox, email }))));
    toast.success('Notification preferences saved.');
  } catch {
    toast.error('Could not save your notification preferences.');
  } finally {
    saving.value = false;
  }
}

onMounted(load);
</script>

<template>
  <ECard :loading="loading">
    <EEmptyState
      v-if="failed"
      icon="cloud_off"
      title="Preferences are unavailable"
      description="Check your connection and try again."
    >
      <EButton label="Try again" type="secondary" @click="load" />
    </EEmptyState>

    <template v-else>
      <p class="preferences__hint">Choose how you hear about each kind of notification.</p>

      <ETable
        card-transparent
        card-flush
        hide-actions
        :stateful="false"
        :load-on-init="false"
        :paginator="false"
        :render-result-text-header="false"
        :table-headers="headers"
        :items="rows"
      >
        <template #categoryLabel="{ item }">
          {{ item.categoryLabel }}
          <span v-if="isMissingChannel(item)" class="preferences__error" role="alert">
            Keep at least one channel on.
          </span>
        </template>
        <template #inbox="{ item }">
          <ECheckbox
            :id="`preference-${item.category}-inbox`"
            v-model="item.inbox"
            :disabled="saving"
            :aria-label="`${item.categoryLabel}: in app`"
          />
        </template>
        <template #email="{ item }">
          <ECheckbox
            :id="`preference-${item.category}-email`"
            v-model="item.email"
            :disabled="saving"
            :aria-label="`${item.categoryLabel}: email`"
          />
        </template>
      </ETable>

      <div class="preferences__actions">
        <EButton label="Save" :disabled="!changed.length || invalid" :loading="saving" @click="save" />
      </div>
    </template>
  </ECard>
</template>

<style lang="scss" scoped>
.preferences__hint {
  margin: 0 0 var(--e-space-4);
  font-size: var(--e-font-size-sm);
  color: var(--e-color-text-secondary);
}

.preferences__error {
  display: block;
  font-size: var(--e-font-size-sm);
  color: var(--e-color-danger);
}

.preferences__actions {
  display: flex;
  justify-content: flex-end;
  margin-top: var(--e-space-4);
}
</style>
