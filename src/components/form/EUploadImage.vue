<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { Cropper } from 'vue-advanced-cropper';
import 'vue-advanced-cropper/dist/style.css';
import EIcon from '../icon/EIcon.vue';
import EModal from '../overlay/EModal.vue';
import EFieldMessage from './internal/EFieldMessage.vue';
import { useFormDisabled } from '../../composables/formDisabled';
import { formatFileSize } from '../../utils/fileHelper';

/**
 * EUploadImage — seletor de imagem única, no formato "attachment" (miniatura
 * + nome/tamanho + ações no canto), no mesmo espírito visual do componente
 * Attachment da shadcn (https://ui.shadcn.com/docs/components/base/attachment#image)
 * — cartão com borda, miniatura quadrada à esquerda (ou em cima, se
 * `orientation="vertical"`), texto ao lado e um botão de remover no canto.
 * Borda tracejada quando vazio (nenhuma imagem escolhida nem `preview`).
 *
 * Diferente do `EFileInput` (dropzone genérico, para qualquer tipo de
 * arquivo), o `EUploadImage` é especializado em imagem — não tem
 * drag-and-drop nem `variant`, sempre um cartão clicável — e sabe recortar a
 * imagem antes de confirmar a escolha, via a prop `crop`.
 *
 * `v-model` é o `File` final (já recortado, quando `crop` é `true`) ou
 * `null` — o componente **não** envia nada pra nenhuma API sozinho, igual a
 * todo outro input concreto da lib.
 *
 * Com `crop`, escolher uma imagem abre um `EModal` com a imagem pra
 * recortar (via `vue-advanced-cropper`) numa proporção fixa
 * (`cropAspectRatio`) — o usuário só arrasta/dá zoom na imagem por trás da
 * máscara, sem redimensionar a máscara em si. Confirmar gera um novo `File`
 * a partir do recorte (via `canvas.toBlob`); cancelar descarta a escolha e
 * mantém o valor anterior. Um botão "recortar novamente" (ícone `crop`)
 * aparece ao lado do de remover sempre que já existe uma imagem escolhida —
 * reabre o modal a partir da imagem original (antes do recorte), não do
 * recorte já aplicado, pra não perder qualidade recortando em cima de um
 * recorte anterior.
 *
 * @example Básico, sem crop
 * <EUploadImage v-model="foto" label="Foto do produto" />
 *
 * Com `removable-preview`, o botão de remover também aparece pra imagem já salva (`preview`, sem arquivo novo
 * escolhido) e emite `remove-preview` — quem usa confirma e apaga na API (o componente não apaga nada sozinho)
 * e depois limpa o `preview`. Com um arquivo novo escolhido, o mesmo botão primeiro descarta a escolha (volta pro
 * `preview`).
 *
 * Com `hide-details` o cartão é só a miniatura (sem nome/tamanho): vazio, mostra o ícone e o `placeholder` dentro
 * dela; com imagem, só a imagem. Útil sem `label`, num espaço quadrado medido pela tela (o cartão ocupa a largura
 * do componente e fica quadrado).
 *
 * @example Só a miniatura, com placeholder no lugar do label
 * <EUploadImage v-model="logo" placeholder="Logo" orientation="vertical" hide-details style="width: 8rem" />
 *
 * @example Imagem salva removível (a app confirma e apaga)
 * <EUploadImage v-model="logo" label="Logo" :preview="logoUrl" removable-preview @remove-preview="confirmRemove" />
 *
 * @example Com crop quadrado (avatar) e imagem já salva
 * <EUploadImage v-model="avatar" label="Foto de perfil" crop :crop-aspect-ratio="1" :preview="avatarUrlSalva" />
 */
const props = defineProps({
  /** Id do campo — usado no `aria-describedby` da mensagem de erro/ajuda. */
  id: {
    type: String,
    default: undefined,
  },

  /** Texto do label, acima do cartão. */
  label: {
    type: String,
    default: '',
  },

  /** Marca o campo como obrigatório: exibe um "*" vermelho ao lado do label. */
  required: {
    type: Boolean,
    default: false,
  },

  /** Mensagem de erro — some quando `disabled` é `true`. Sobrescreve qualquer erro de validação interno (tipo/tamanho). */
  error: {
    type: String,
    default: '',
  },

  /** Mensagem de ajuda exibida embaixo, quando não há erro (externo ou de validação). */
  help: {
    type: String,
    default: '',
  },

  /** Desabilita o campo. */
  disabled: {
    type: Boolean,
    default: false,
  },

  /** Tipos aceitos, formato do atributo `accept` nativo. Vazio aceita qualquer imagem. */
  accept: {
    type: String,
    default: 'image/*',
  },

  /** Tamanho máximo do arquivo original em bytes (checado antes do recorte). `0`/`undefined` desliga a checagem. */
  maxSize: {
    type: Number,
    default: 5 * 1024 * 1024,
  },

  /** URL de uma imagem já existente (ex.: salva no servidor) exibida na miniatura até uma nova ser escolhida. */
  preview: {
    type: String,
    default: '',
  },

  /**
   * Tamanho da miniatura.
   * @values 'small' | 'medium' | 'large'
   */
  size: {
    type: String,
    default: 'medium',
    validator: (value) => ['small', 'medium', 'large'].includes(value),
  },

  /**
   * Orientação do cartão — miniatura ao lado do texto, ou em cima dele
   * ocupando a largura toda (com as ações sobrepostas no canto).
   * @values 'horizontal' | 'vertical'
   */
  orientation: {
    type: String,
    default: 'horizontal',
    validator: (value) => ['horizontal', 'vertical'].includes(value),
  },

  /** Habilita o recorte da imagem (num modal) antes de confirmar a escolha. */
  crop: {
    type: Boolean,
    default: false,
  },

  /** Proporção (largura/altura) da área de recorte — só usada com `crop`. `1` = quadrado. */
  cropAspectRatio: {
    type: Number,
    default: 1,
  },

  /** Texto do cartão vazio (no lugar de "Nenhuma imagem selecionada"); com `hide-details`, aparece dentro da miniatura. Sem `label`, também nomeia o botão de escolher pra leitor de tela. */
  placeholder: {
    type: String,
    default: '',
  },

  /** Cartão só com a miniatura, sem o nome/tamanho do arquivo — o `placeholder` (vazio) vai pra dentro dela. */
  hideDetails: {
    type: Boolean,
    default: false,
  },

  /**
   * Mostra o botão de remover também pra imagem já salva (`preview`, sem arquivo novo escolhido), emitindo
   * `remove-preview` em vez de limpar sozinho — a app confirma, apaga na API e limpa o `preview`.
   */
  removablePreview: {
    type: Boolean,
    default: false,
  },

  /** Estado de carregamento externo (ex.: enquanto a app hospedeira envia o arquivo pra API) — mostra um spinner por cima da miniatura. O componente não sabe fazer upload sozinho. */
  loading: {
    type: Boolean,
    default: false,
  },
});

/** `remove-preview` — pediram pra remover a imagem já salva (`preview`), só com `removable-preview`. */
const emit = defineEmits(['remove-preview']);

const model = defineModel({
  type: File,
  default: null,
});

const formDisabled = useFormDisabled();
const isDisabled = computed(() => props.disabled || formDisabled.value);

const inputRef = ref(null);
const internalError = ref('');
const pickedPreviewUrl = ref('');

const cropModalVisible = ref(false);
const cropSourceUrl = ref('');
const cropperRef = ref(null);
const pendingFile = ref(null);

// Trava o tamanho da área de recorte na proporção fixa (`cropAspectRatio`) —
// o usuário só arrasta/dá zoom na imagem por trás dela, nunca redimensiona a
// máscara em si (todos os handles de canto/borda e as linhas de guia,
// normalmente arrastáveis pra redimensionar, ficam desligados).
const NO_RESIZE = {
  eastNorth: false,
  north: false,
  westNorth: false,
  west: false,
  westSouth: false,
  south: false,
  eastSouth: false,
  east: false,
};
const stencilProps = computed(() => ({
  aspectRatio: props.cropAspectRatio,
  handlers: NO_RESIZE,
  lines: NO_RESIZE,
}));

const previewSrc = computed(() => pickedPreviewUrl.value || props.preview || '');
const hasImage = computed(() => !!previewSrc.value);

const computedHint = computed(() => (props.maxSize ? `Até ${formatFileSize(props.maxSize)}` : ''));

const title = computed(() => {
  if (model.value) return model.value.name;
  if (props.preview) return 'Imagem atual';
  return props.placeholder || 'Nenhuma imagem selecionada';
});

// Nome do botão que abre o seletor: sem label visível, diz o quê (o `placeholder`).
const triggerLabel = computed(() => {
  const name = props.label || props.placeholder;
  return name ? `${name}: escolher imagem` : 'Escolher imagem';
});

const description = computed(() => {
  if (model.value) return formatFileSize(model.value.size);
  return computedHint.value;
});

function isAccepted(file, accept) {
  if (!accept) return true;

  return accept
    .split(',')
    .map((pattern) => pattern.trim())
    .filter(Boolean)
    .some((pattern) => {
      if (pattern.endsWith('/*')) return file.type.startsWith(pattern.slice(0, -1));
      if (pattern.startsWith('.')) return file.name.toLowerCase().endsWith(pattern.toLowerCase());
      return file.type === pattern;
    });
}

// Sem isso, escolher o MESMO arquivo (ex.: depois de cancelar o recorte)
// duas vezes seguidas não dispara `@change` na segunda vez.
function resetNativeInput() {
  if (inputRef.value) inputRef.value.value = '';
}

function revokeCropSource() {
  if (cropSourceUrl.value) {
    URL.revokeObjectURL(cropSourceUrl.value);
    cropSourceUrl.value = '';
  }
}

function applyFile(file) {
  internalError.value = '';
  model.value = file;
}

function openCropModal(file) {
  revokeCropSource();
  pendingFile.value = file;
  cropSourceUrl.value = URL.createObjectURL(file);
  cropModalVisible.value = true;
}

function handleFiles(fileList) {
  if (isDisabled.value) return;

  const file = fileList?.[0];
  if (!file) return;

  if (!isAccepted(file, props.accept)) {
    internalError.value = 'Tipo de arquivo não permitido.';
    resetNativeInput();
    return;
  }

  if (props.maxSize && file.size > props.maxSize) {
    internalError.value = `Arquivo muito grande — máximo de ${formatFileSize(props.maxSize)}.`;
    resetNativeInput();
    return;
  }

  resetNativeInput();

  if (props.crop) {
    openCropModal(file);
    return;
  }

  applyFile(file);
}

function triggerPick() {
  if (isDisabled.value) return;
  inputRef.value?.click();
}

function onNativeChange(event) {
  handleFiles(event.target.files);
}

// Remover: com arquivo novo, descarta a escolha (volta pro `preview`); sem ele, pede pra apagar a imagem salva.
function removeImage() {
  if (model.value) clearSelection();
  else if (props.removablePreview && props.preview) emit('remove-preview');
}

const canRemove = computed(() => !!model.value || (props.removablePreview && !!props.preview));

function clearSelection() {
  if (isDisabled.value) return;
  internalError.value = '';
  model.value = null;
  pendingFile.value = null;
  resetNativeInput();
}

function reopenCrop() {
  if (isDisabled.value || !pendingFile.value) return;
  openCropModal(pendingFile.value);
}

function closeCropModal() {
  cropModalVisible.value = false;
  revokeCropSource();
}

function cancelCrop() {
  // Mantém `pendingFile` — é o que permite "recortar novamente" a partir da
  // imagem original mesmo depois de cancelar uma tentativa de recorte.
  closeCropModal();
}

function confirmCrop() {
  const result = cropperRef.value?.getResult();
  const canvas = result?.canvas;
  if (!canvas) return;

  const sourceType = pendingFile.value?.type || 'image/png';
  const sourceName = pendingFile.value?.name || 'imagem.png';

  canvas.toBlob((blob) => {
    if (!blob) return;

    applyFile(new File([blob], sourceName, { type: blob.type || sourceType }));
    closeCropModal();
  }, sourceType);
}

// Preview do arquivo recém-escolhido/recortado é um object URL local —
// revoga o anterior sempre que troca (novo arquivo, ou limpo de volta pra
// `null`) e no desmonte, pra não vazar memória.
function updatePickedPreview() {
  if (pickedPreviewUrl.value) {
    URL.revokeObjectURL(pickedPreviewUrl.value);
    pickedPreviewUrl.value = '';
  }
  if (model.value) {
    pickedPreviewUrl.value = URL.createObjectURL(model.value);
  }
}

watch(model, updatePickedPreview);

// Cobre fechar o modal por qualquer caminho que não passa por `cancelCrop`/
// `confirmCrop` (o "×" do EModal, Esc, clique fora) — sem isso, o object URL
// da imagem em recorte só seria revogado na próxima vez que o modal abrisse
// de novo (`openCropModal` já revoga o anterior), ou no desmonte do
// componente. `revokeCropSource` já é seguro de chamar mais de uma vez.
watch(cropModalVisible, (visible) => {
  if (!visible) revokeCropSource();
});

onBeforeUnmount(() => {
  if (pickedPreviewUrl.value) URL.revokeObjectURL(pickedPreviewUrl.value);
  revokeCropSource();
});
</script>

<template>
  <div class="e-upload-image">
    <label v-if="label" class="e-upload-image__label">
      {{ label }}<span v-if="required" class="e-upload-image__required" aria-hidden="true">*</span>
    </label>

    <input
      :id="id"
      ref="inputRef"
      type="file"
      class="e-upload-image__native"
      :accept="accept"
      :disabled="isDisabled"
      @change="onNativeChange"
      @click.stop
    />

    <div
      class="e-upload-image__card"
      :class="[
        `e-upload-image__card--size-${size}`,
        `e-upload-image__card--orientation-${orientation}`,
        {
          'e-upload-image__card--idle': !hasImage,
          'e-upload-image__card--disabled': isDisabled,
          'e-upload-image__card--error': !!(error || internalError),
          'e-upload-image__card--bare': hideDetails,
        },
      ]"
    >
      <button
        type="button"
        class="e-upload-image__trigger"
        :disabled="isDisabled"
        :aria-label="triggerLabel"
        :aria-describedby="id && (error || internalError || help) ? `${id}-message` : undefined"
        @click="triggerPick"
      />

      <div class="e-upload-image__media">
        <img
          v-if="hasImage"
          :src="previewSrc"
          class="e-upload-image__img"
          alt="Pré-visualização da imagem selecionada"
        />
        <template v-else>
          <EIcon icon="image" size="large" class="e-upload-image__icon" />
          <span v-if="hideDetails && placeholder" class="e-upload-image__placeholder">{{ placeholder }}</span>
        </template>

        <div v-if="loading" class="e-upload-image__loading">
          <EIcon icon="progress_activity" class="e-upload-image__spinner" />
        </div>
      </div>

      <div v-if="!hideDetails" class="e-upload-image__content">
        <span class="e-upload-image__title">{{ title }}</span>
        <span v-if="description" class="e-upload-image__description">{{ description }}</span>
      </div>

      <div v-if="!isDisabled && !loading && (model || hasImage)" class="e-upload-image__actions">
        <button
          v-if="crop && pendingFile"
          type="button"
          class="e-upload-image__action"
          aria-label="Recortar novamente"
          @click.stop="reopenCrop"
        >
          <EIcon icon="crop" size="small" />
        </button>
        <button
          v-if="canRemove"
          type="button"
          class="e-upload-image__action"
          aria-label="Remover imagem"
          @click.stop="removeImage"
        >
          <EIcon icon="close" size="small" />
        </button>
      </div>
    </div>

    <EFieldMessage :id="id" :error="error || internalError" :help="help" :disabled="isDisabled" />

    <EModal
      v-model:visible="cropModalVisible"
      title="Recortar imagem"
      size="large"
      confirm-button-label="Confirmar recorte"
      @confirm="confirmCrop"
      @cancel="cancelCrop"
    >
      <Cropper
        v-if="cropSourceUrl"
        ref="cropperRef"
        class="e-upload-image__cropper"
        :src="cropSourceUrl"
        :stencil-props="stencilProps"
        image-restriction="stencil"
      />
    </EModal>
  </div>
</template>

<style lang="scss" scoped>
.e-upload-image {
  font-family: var(--e-font-family-base);
}

.e-upload-image__label {
  display: block;
  margin-bottom: var(--e-space-2);
  font-size: var(--e-font-size-sm);
  font-weight: var(--e-font-weight-medium);
  color: var(--e-color-text);
}

.e-upload-image__required {
  color: var(--e-color-danger);
  margin-left: 2px;
}

.e-upload-image__native {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

.e-upload-image__card {
  position: relative;
  display: flex;
  align-items: center;
  gap: var(--e-space-3);
  width: fit-content;
  max-width: 100%;
  padding: var(--e-space-2);
  box-sizing: border-box;
  background: var(--e-color-surface);
  border: 1px solid var(--e-color-border);
  border-radius: var(--e-radius-lg);
  transition:
    background var(--e-transition-fast),
    border-color var(--e-transition-fast);

  &:has(.e-upload-image__trigger:hover) {
    background: var(--e-color-surface-hover);
  }

  &:has(.e-upload-image__trigger:focus-visible) {
    border-color: var(--e-color-primary-border);
    outline: 2px solid var(--e-color-primary-border);
    outline-offset: 2px;
  }

  &--idle {
    border-style: dashed;
  }

  &--error {
    border-color: var(--e-color-danger);
  }

  &--disabled {
    opacity: 0.6;

    .e-upload-image__trigger {
      cursor: not-allowed;
    }
  }

  &--orientation-vertical {
    flex-direction: column;
    align-items: stretch;
    width: 100%;

    .e-upload-image__actions {
      position: absolute;
      top: var(--e-space-3);
      right: var(--e-space-3);
    }
  }

  // ---- tamanho da miniatura ----
  // Só vale em `orientation="horizontal"` — no vertical, a miniatura sempre
  // ocupa a largura toda do cartão (ver regra depois desta, que vence por
  // vir declarada por último), então `size` não tem efeito nela.
  &--size-small .e-upload-image__media {
    width: 64px;
    height: 64px;
  }

  &--size-medium .e-upload-image__media {
    width: 96px;
    height: 96px;
  }

  &--size-large .e-upload-image__media {
    width: 144px;
    height: 144px;
  }

  &--orientation-vertical .e-upload-image__media {
    width: 100%;
    height: auto;
  }

  // Só a miniatura: sem o vão do texto; o placeholder (vazio) empilha embaixo do ícone.
  &--bare {
    gap: 0;

    .e-upload-image__media {
      flex-direction: column;
      gap: var(--e-space-1);
    }
  }
}

.e-upload-image__placeholder {
  font-size: var(--e-font-size-sm);
  font-weight: var(--e-font-weight-medium);
  color: var(--e-color-text-secondary);
}

.e-upload-image__trigger {
  position: absolute;
  inset: 0;
  z-index: 1;
  width: 100%;
  height: 100%;
  padding: 0;
  border: none;
  background: transparent;
  cursor: pointer;
  outline: none;
}

.e-upload-image__media {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  aspect-ratio: 1;
  overflow: hidden;
  background: var(--e-color-surface-hover);
  border-radius: var(--e-radius-md);
}

.e-upload-image__img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.e-upload-image__icon {
  color: var(--e-color-text-disabled);
}

.e-upload-image__content {
  display: flex;
  flex-direction: column;
  min-width: 0;
  gap: 2px;
  padding-inline-end: var(--e-space-2);
}

.e-upload-image__title {
  font-size: var(--e-font-size-sm);
  font-weight: var(--e-font-weight-medium);
  color: var(--e-color-text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.e-upload-image__description {
  font-size: var(--e-font-size-xs);
  color: var(--e-color-text-secondary);
}

.e-upload-image__card--error .e-upload-image__description {
  color: var(--e-color-danger);
}

.e-upload-image__actions {
  position: relative;
  z-index: 2;
  display: flex;
  align-items: center;
  gap: var(--e-space-1);
  flex-shrink: 0;
  margin-inline-start: auto;
}

.e-upload-image__action {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border: none;
  border-radius: var(--e-radius-full);
  background: var(--e-color-surface);
  color: var(--e-color-text-secondary);
  cursor: pointer;

  &:hover {
    background: var(--e-color-surface-hover);
    color: var(--e-color-text);
  }

  &:focus-visible {
    outline: 2px solid var(--e-color-primary-border);
    outline-offset: 2px;
  }
}

.e-upload-image__loading {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgb(0 0 0 / 35%);
  color: #fff;
}

.e-upload-image__spinner {
  animation: e-upload-image-spin 0.8s linear infinite;
}

@keyframes e-upload-image-spin {
  to {
    transform: rotate(360deg);
  }
}

.e-upload-image__cropper {
  width: 100%;
  height: 420px;
  background: var(--e-color-bg);
}
</style>
