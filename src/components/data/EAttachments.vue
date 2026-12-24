<script setup>
import { computed, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue';
import EButton from '../button/EButton.vue';
import EIcon from '../icon/EIcon.vue';
import ECheckbox from '../form/ECheckbox.vue';
import EFileInput from '../form/EFileInput.vue';
import ECallout from '../panel/ECallout.vue';
import ESkeleton from '../panel/ESkeleton.vue';
import ETable from './ETable.vue';
import EStatusBadge from './EStatusBadge.vue';
import { useModal } from '../../composables/modal';
import { useToast } from '../../composables/toast';
import { formatFileSize, saveFile } from '../../utils/fileHelper';
import { formatDateTime, toIsoDateTime } from '../../utils/dateTimeFormatter';

/**
 * EAttachments — anexos de um registro: envio no topo (um arquivo por vez, faixa compacta do `EFileInput` que vira a
 * linha do arquivo escolhido, com progresso na borda e "Cancel") e a lista numa `ETable` — nome (clicar baixa), tipo,
 * tamanho, quando/quem anexou, baixar e excluir (confirmado pelo `useModal`; quem não pode vê o botão desabilitado
 * com o motivo). Sem anexos, só o envio (ele já convida a começar).
 *
 * Quem fala com a API é o `source` (a tela monta, um por registro):
 * - `list()` → `{ maxSize, contentTypes, canRestrict?, attachments: [{ id, fileName, contentType, size,
 *   uploadedByName, uploadedAt, canDelete, restricted? }] }`;
 * - `upload(file, { restricted, onProgress(0–100), signal })` → a mesma resposta, atualizada;
 * - `download(item)` → `Blob` (endpoint autenticado: um link direto não mandaria o token);
 * - `remove(item)` → a mesma resposta, atualizada.
 * Trocar o `source` (outro registro) busca de novo. Com `initial`, não busca ao montar. Emite `change` com cada
 * resposta (ex.: o total no contador de uma aba).
 *
 * Restrição opcional: com `restrict-label` e `canRestrict` na resposta, o envio ganha um checkbox com esse texto e os
 * itens `restricted` levam o selo `restricted-label` (ex.: "Client users only" no Flow).
 *
 * @example
 * <EAttachments :source="attachmentSource" :initial="data" @change="data = $event" />
 */
const props = defineProps({
  source: {
    type: Object,
    required: true,
  },
  /** Resposta do `list()` já carregada. */
  initial: {
    type: Object,
    default: null,
  },
  /** Prefixo dos ids dos campos (padrão: um gerado). */
  id: {
    type: String,
    default: '',
  },
  /** Texto do checkbox de restringir o anexo (só aparece com `canRestrict` na resposta). */
  restrictLabel: {
    type: String,
    default: '',
  },
  /** Selo dos anexos restritos. */
  restrictedLabel: {
    type: String,
    default: 'Restricted',
  },
  /** Sem o envio (quem só pode ver): fica a lista, com baixar e excluir. */
  hideUpload: {
    type: Boolean,
    default: false,
  },
  /** Motivo do excluir desabilitado. */
  deleteHint: {
    type: String,
    default: 'Only who attached it can delete it',
  },
  /** Título dos toasts. */
  title: {
    type: String,
    default: 'Attachments',
  },
});

const emit = defineEmits(['change']);

const toast = useToast();
const modal = useModal();
const generatedId = useId();
const baseId = computed(() => props.id || `attachments-${generatedId}`);

const DEFAULT_MAX_SIZE = 10 * 1024 * 1024;
const IMAGES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
// Rótulo, ícone e extensões de cada tipo conhecido (as extensões entram no `accept` junto do tipo).
const TYPES = {
  'application/pdf': { label: 'PDF', icon: 'picture_as_pdf', extensions: ['.pdf'] },
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': {
    label: 'Word',
    icon: 'description',
    extensions: ['.docx'],
  },
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': {
    label: 'Excel',
    icon: 'table_chart',
    extensions: ['.xlsx'],
  },
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': {
    label: 'PowerPoint',
    icon: 'slideshow',
    extensions: ['.pptx'],
  },
  'image/jpeg': { label: 'JPEG', icon: 'image', extensions: ['.jpg', '.jpeg'] },
  'image/png': { label: 'PNG', icon: 'image', extensions: ['.png'] },
  'image/webp': { label: 'WebP', icon: 'image', extensions: ['.webp'] },
  'image/gif': { label: 'GIF', icon: 'image', extensions: ['.gif'] },
};
const TABLE_HEADERS = [
  { label: 'Name', field: 'fileName' },
  { label: 'Type', field: 'contentType' },
  { label: 'Size', field: 'size' },
  { label: 'Attached', field: 'uploadedAt' },
];

const attachments = ref([]);
const canRestrict = ref(false);
const maxSize = ref(DEFAULT_MAX_SIZE);
const contentTypes = ref(['application/pdf', ...IMAGES]);
const loading = ref(true);
const failed = ref(false);

const file = ref(null);
const restricted = ref(false);
const progress = ref(0);
const uploading = ref(false);
let upload = null;
const downloading = ref(null);
const deleting = ref(null);

const sizeLimit = computed(() => formatFileSize(maxSize.value));
const restrictedBadge = computed(() => [
  { value: 'RESTRICTED', label: props.restrictedLabel, color: 'var(--e-color-warning)' },
]);
const accept = computed(() =>
  contentTypes.value.flatMap((type) => [type, ...(TYPES[type]?.extensions ?? [])]).join(','),
);
// "PDF, Word or images (JPEG, PNG)": imagens juntas no fim.
const typesText = computed(() => {
  const others = contentTypes.value.filter((type) => !IMAGES.includes(type)).map((type) => TYPES[type]?.label ?? type);
  const images = contentTypes.value.filter((type) => IMAGES.includes(type)).map((type) => TYPES[type].label);
  const parts = [...others, ...(images.length ? [`images (${images.join(', ')})`] : [])];
  return parts.length > 1 ? `${parts.slice(0, -1).join(', ')} or ${parts.at(-1)}` : (parts[0] ?? '');
});
const placeholder = computed(() =>
  contentTypes.value.every((type) => type === 'application/pdf' || IMAGES.includes(type))
    ? 'Drop an image or PDF here, or choose a file'
    : 'Drop a file here, or choose one',
);

const typeLabel = (type) => TYPES[type]?.label ?? type;
const typeIcon = (type) => TYPES[type]?.icon ?? 'draft';

function apply(data) {
  attachments.value = data?.attachments || [];
  canRestrict.value = !!data?.canRestrict && !!props.restrictLabel;
  if (data?.maxSize) maxSize.value = data.maxSize;
  if (data?.contentTypes?.length) contentTypes.value = data.contentTypes;
  emit('change', data);
}

async function load() {
  loading.value = true;
  failed.value = false;
  try {
    apply(await props.source.list());
  } catch {
    failed.value = true;
  } finally {
    loading.value = false;
  }
}

function message(error, fallback) {
  const detail = error?.response?.data?.message?.split(': ').slice(-1)[0];
  return detail ? detail.charAt(0).toUpperCase() + detail.slice(1) + '.' : fallback;
}

async function send() {
  if (!file.value || uploading.value) return;
  const name = file.value.name;
  upload = new AbortController();
  uploading.value = true;
  progress.value = 0;
  try {
    apply(
      await props.source.upload(file.value, {
        restricted: canRestrict.value && restricted.value,
        onProgress: (value) => (progress.value = value),
        signal: upload.signal,
      }),
    );
    toast.success(`${name} attached.`, props.title);
    file.value = null;
    restricted.value = false;
  } catch (error) {
    if (!upload.signal.aborted) toast.error(message(error, `Could not attach ${name}. Try again.`), props.title);
  } finally {
    uploading.value = false;
    upload = null;
  }
}

function cancelUpload() {
  upload?.abort();
}

async function download(item) {
  downloading.value = item.id;
  try {
    saveFile(await props.source.download(item), item.fileName);
  } catch {
    toast.error(`Could not download ${item.fileName}. Try again.`, props.title);
  } finally {
    downloading.value = null;
  }
}

function confirmDelete(item) {
  modal.onDelete({
    title: `Delete ${item.fileName}?`,
    message: "The file is removed for everyone. This can't be undone.",
    confirmButtonLabel: 'Delete',
    cancelButtonLabel: 'Cancel',
    onConfirm: () => remove(item),
  });
}

async function remove(item) {
  deleting.value = item.id;
  try {
    apply(await props.source.remove(item));
    toast.success(`${item.fileName} deleted.`, props.title);
  } catch (error) {
    toast.error(message(error, `Could not delete ${item.fileName}. Try again.`), props.title);
  } finally {
    deleting.value = null;
  }
}

watch(() => props.source, load);
onMounted(() => {
  if (!props.initial) return load();
  apply(props.initial);
  loading.value = false;
});
onBeforeUnmount(cancelUpload);

defineExpose({ reload: load });
</script>

<template>
  <div class="e-attachments">
    <!-- Uma faixa só: vazia é onde soltar/escolher; com arquivo vira a linha dele (e o progresso corre na borda). -->
    <form v-if="!hideUpload" class="e-attachments__upload" novalidate @submit.prevent="send">
      <EFileInput
        :id="`${baseId}-file`"
        v-model="file"
        compact
        :placeholder="placeholder"
        :hint="`Up to ${sizeLimit}`"
        :accept="accept"
        :max-size="maxSize"
        :type-error-message="`Only ${typesText} are allowed.`"
        :size-error-message="`The file must be at most ${sizeLimit}.`"
        :progress="uploading ? progress : null"
        :disabled="uploading"
      />
      <!-- Só com arquivo escolhido: antes disso nenhuma das duas coisas tem o que fazer. -->
      <div v-if="file" class="e-attachments__staged">
        <ECheckbox
          v-if="canRestrict"
          :id="`${baseId}-restricted`"
          v-model="restricted"
          :label="restrictLabel"
          :disabled="uploading"
        />
        <div class="e-attachments__actions">
          <EButton v-if="uploading" type="secondary" outlined label="Cancel" @click="cancelUpload" />
          <EButton
            native-type="submit"
            label="Upload"
            prepend-icon="upload"
            :loading="uploading"
            :loading-label="`Uploading ${progress}%`"
          />
        </div>
      </div>
    </form>

    <ESkeleton v-if="loading && !attachments.length" height="6rem" aria-busy="true" />
    <ECallout v-else-if="failed" type="danger" role="alert">
      Could not load the attachments.
      <EButton label="Try again" ghost size="small" @click="load" />
    </ECallout>
    <ETable
      v-else-if="attachments.length"
      :stateful="false"
      :table-headers="TABLE_HEADERS"
      :render-result-text-header="false"
      :load-on-init="false"
      :paginator="false"
      :items="attachments"
      actions-label="Actions"
      card-transparent
      card-flush
    >
      <template #fileName="{ item }">
        <span class="e-attachments__name">
          <EIcon :icon="typeIcon(item.contentType)" size="small" aria-hidden="true" />
          <button type="button" class="e-attachments__link" :disabled="downloading === item.id" @click="download(item)">
            {{ item.fileName }}
          </button>
          <EStatusBadge v-if="item.restricted" value="RESTRICTED" :options="restrictedBadge" />
        </span>
      </template>
      <template #contentType="{ item }">{{ typeLabel(item.contentType) }}</template>
      <template #size="{ item }">
        <span class="e-attachments__nowrap">{{ formatFileSize(item.size) }}</span>
      </template>
      <template #uploadedAt="{ item }">
        <span class="e-attachments__attached">
          <time :datetime="toIsoDateTime(item.uploadedAt)">{{ formatDateTime(item.uploadedAt) }}</time>
          <span class="e-attachments__muted">{{ item.uploadedByName }}</span>
        </span>
      </template>
      <template #acoes="{ item }">
        <EButton
          icon="download"
          ghost
          rounded
          size="small"
          :label="`Download ${item.fileName}`"
          tooltip="Download"
          :loading="downloading === item.id"
          @click="download(item)"
        />
        <EButton
          icon="delete"
          type="danger"
          ghost
          rounded
          size="small"
          :label="`Delete ${item.fileName}`"
          :tooltip="item.canDelete ? 'Delete' : deleteHint"
          :disabled="!item.canDelete || (deleting !== null && deleting !== item.id)"
          :loading="deleting === item.id"
          @click="confirmDelete(item)"
        />
      </template>
    </ETable>
  </div>
</template>

<style scoped>
.e-attachments {
  display: flex;
  flex-direction: column;
  gap: var(--e-space-5);
}

.e-attachments__upload {
  display: flex;
  flex-direction: column;
  gap: var(--e-space-3);
}

.e-attachments__staged {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--e-space-3);
}

.e-attachments__actions {
  display: flex;
  gap: var(--e-space-2);
  margin-left: auto;
}

.e-attachments__name {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--e-space-1) var(--e-space-2);
  min-width: 12rem;
  color: var(--e-color-text-secondary);
}

.e-attachments__link {
  padding: 0;
  border: none;
  background: none;
  font: inherit;
  font-weight: var(--e-font-weight-medium);
  color: var(--e-color-primary);
  text-align: left;
  overflow-wrap: anywhere;
  cursor: pointer;
}

.e-attachments__link:hover {
  text-decoration: underline;
}

.e-attachments__link:focus-visible {
  outline: 2px solid var(--e-color-primary-border);
  outline-offset: 2px;
  border-radius: var(--e-radius-sm);
}

.e-attachments__link:disabled {
  cursor: progress;
  opacity: 0.7;
}

.e-attachments__nowrap {
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

.e-attachments__attached {
  display: flex;
  flex-direction: column;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

.e-attachments__muted {
  font-size: var(--e-font-size-xs);
  color: var(--e-color-text-secondary);
}
</style>
