<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import EIcon from '../icon/EIcon.vue';
import EButton from '../button/EButton.vue';
import EFieldMessage from './internal/EFieldMessage.vue';
import { useFormDisabled } from '../../composables/formDisabled';
import { formatFileSize } from '../../utils/fileHelper';

defineOptions({ inheritAttrs: false });

/**
 * EFileInput — seletor de arquivo único, com validação de tipo/tamanho e
 * pré-visualização de imagem embutida. Não usa o `EInputWrapper` (não é um
 * campo de texto com label dentro de uma caixa com borda) — segue o mesmo
 * espírito de `ECheckbox`/`EToggleSwitch`: usa `EFieldMessage` pra
 * erro/ajuda.
 *
 * `v-model` é o `File` recém-escolhido, ou `null` — o componente **não**
 * envia nada pra nenhuma API sozinho (igual a todo outro input concreto da
 * lib, é "burro" de propósito); quem monta a view decide o que fazer com o
 * `File` (upload via `service`, preview, etc.).
 *
 * Dois `variant`:
 * - `"dropzone"` (padrão) — área clicável e com suporte a drag-and-drop,
 *   com ícone/`placeholder`/dica quando vazia. Imagem escolhida vira preview;
 *   qualquer outro arquivo (PDF etc.) vira a linha dele (ícone do tipo, nome,
 *   tamanho, "×"). `compact` deixa a área baixa (uma linha) e mostra sempre a
 *   linha do arquivo, nunca a preview — pensado pra anexos. `progress`
 *   (0–100) desenha a barra de envio na borda de baixo da área.
 * - `"button"` — só um `EButton` que abre o seletor nativo; mostra o nome
 *   do arquivo escolhido no lugar do label do botão.
 *
 * `preview` (URL) mostra uma imagem já existente (ex.: avatar já salvo no
 * servidor) enquanto nenhum arquivo novo foi escolhido — assim que um
 * arquivo é escolhido, a preview passa a ser a do próprio arquivo (via
 * `URL.createObjectURL`, revogada automaticamente na troca/desmonte). Um
 * "×" sobre a preview limpa só a escolha local (`v-model` volta a `null`),
 * voltando a mostrar `preview` — não afeta o que está salvo no servidor,
 * isso é responsabilidade de quem usa (ex.: um botão "Remover" à parte).
 *
 * `circle` (junto de `size`) faz a área de preview/dropzone renderizar como
 * círculo — pensado pra avatar. `loading` (externo — o componente não sabe
 * se está fazendo upload) mostra um spinner por cima, útil enquanto a
 * app hospedeira envia o `File` pra API.
 *
 * @example Avatar circular
 * <EFileInput v-model="newAvatar" accept="image/*" :max-size="5 * 1024 * 1024" circle :size="96" :preview="currentAvatarUrl" :loading="uploading" />
 *
 * @example Documento, variante botão
 * <EFileInput v-model="file" variant="button" accept=".pdf,.doc,.docx" label="Contrato assinado" />
 */
const props = defineProps({
  /** Id do campo — usado no `aria-describedby` da mensagem de erro/ajuda. */
  id: {
    type: String,
    default: undefined,
  },

  /** Texto do label, acima da área de seleção. */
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

  /**
   * Estilo da área de seleção.
   * @values 'dropzone' | 'button'
   */
  variant: {
    type: String,
    default: 'dropzone',
    validator: (value) => ['dropzone', 'button'].includes(value),
  },

  /** Tipos aceitos, formato do atributo `accept` nativo (ex.: `"image/*"`, `".pdf,.doc"`) — também usado pra validar o arquivo escolhido (drag-and-drop não passa pelo `accept` nativo do navegador sozinho). Vazio aceita qualquer tipo. */
  accept: {
    type: String,
    default: '',
  },

  /** Tamanho máximo em bytes. `0`/`undefined` desliga a checagem. */
  maxSize: {
    type: Number,
    default: 5 * 1024 * 1024,
  },

  /** Dropzone baixa, de uma linha (ex.: anexos): sem preview de imagem — o arquivo escolhido aparece como linha (nome, tamanho). Sem efeito no `variant: "button"` e junto de `circle`. */
  compact: {
    type: Boolean,
    default: false,
  },

  /** Texto de instrução da área vazia (`dropzone`). */
  placeholder: {
    type: String,
    default: 'Arraste um arquivo ou clique pra escolher',
  },

  /** Progresso de envio (0–100) feito por quem usa — vira uma barra na borda de baixo da dropzone. `null` esconde. */
  progress: {
    type: Number,
    default: null,
  },

  /** Erro quando o arquivo escolhido não bate com `accept`. */
  typeErrorMessage: {
    type: String,
    default: 'Tipo de arquivo não permitido.',
  },

  /** Erro quando o arquivo passa de `maxSize`. Sem isso, é gerado a partir de `maxSize` ("Arquivo muito grande — máximo de 5 MB."). */
  sizeErrorMessage: {
    type: String,
    default: '',
  },

  /** Texto de ajuda sobre tipo/tamanho aceitos. Sem isso, é gerado automaticamente a partir de `maxSize`. */
  hint: {
    type: String,
    default: '',
  },

  /** URL de uma imagem já existente (ex.: avatar salvo) exibida como preview até um arquivo novo ser escolhido. */
  preview: {
    type: String,
    default: '',
  },

  /** Renderiza a área de preview/dropzone como círculo (pensado pra avatar). Sem efeito no `variant: "button"`. */
  circle: {
    type: Boolean,
    default: false,
  },

  /** Diâmetro (px) da área quando `circle` é `true`. */
  size: {
    type: [Number, String],
    default: 96,
  },

  /** Texto do botão quando `variant: "button"` e nenhum arquivo foi escolhido. */
  buttonLabel: {
    type: String,
    default: 'Escolher arquivo',
  },

  /** Estado de carregamento externo (ex.: enquanto a app hospedeira envia o arquivo pra API) — mostra um spinner por cima da preview/botão. O componente não sabe fazer upload sozinho. */
  loading: {
    type: Boolean,
    default: false,
  },
});

const model = defineModel({
  type: File,
  default: null,
});

const formDisabled = useFormDisabled();
const isDisabled = computed(() => props.disabled || formDisabled.value);

const inputRef = ref(null);
const isDragging = ref(false);
const internalError = ref('');
const pickedPreviewUrl = ref('');

const previewSrc = computed(() => pickedPreviewUrl.value || props.preview || '');
const sizeStyle = computed(() => (props.circle ? { width: `${props.size}px`, height: `${props.size}px` } : undefined));

const fileIcon = computed(() => {
  const type = model.value?.type || '';
  if (type.startsWith('image/')) return 'image';
  if (type === 'application/pdf') return 'picture_as_pdf';
  return 'description';
});
// Preview só de imagem e fora do `compact`; o resto (arquivo sem preview, ou o `compact` vazio) é a linha.
const pickedNonImage = computed(() => !!model.value && !model.value.type?.startsWith('image/'));
const showPreview = computed(() => !!previewSrc.value && !pickedNonImage.value && !(props.compact && !props.circle));
const showRow = computed(() => !showPreview.value && !props.circle && (!!model.value || props.compact));
const progressWidth = computed(() => `${Math.min(100, Math.max(0, props.progress || 0))}%`);

const computedHint = computed(() => props.hint || (props.maxSize ? `Até ${formatFileSize(props.maxSize)}` : ''));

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

// Sem isso, escolher o MESMO arquivo (ex.: depois de um erro de validação)
// duas vezes seguidas não dispara `@change` na segunda vez — o navegador só
// notifica quando o valor do input realmente muda.
function resetNativeInput() {
  if (inputRef.value) inputRef.value.value = '';
}

function handleFiles(fileList) {
  if (isDisabled.value) return;

  const file = fileList?.[0];
  if (!file) return;

  if (!isAccepted(file, props.accept)) {
    internalError.value = props.typeErrorMessage;
    resetNativeInput();
    return;
  }

  if (props.maxSize && file.size > props.maxSize) {
    internalError.value =
      props.sizeErrorMessage || `Arquivo muito grande — máximo de ${formatFileSize(props.maxSize)}.`;
    resetNativeInput();
    return;
  }

  internalError.value = '';
  model.value = file;
}

function triggerPick() {
  if (isDisabled.value) return;
  inputRef.value?.click();
}

function onNativeChange(event) {
  handleFiles(event.target.files);
}

function onDrop(event) {
  isDragging.value = false;
  handleFiles(event.dataTransfer?.files);
}

function clearSelection() {
  if (isDisabled.value) return;
  internalError.value = '';
  model.value = null;
  resetNativeInput();
}

// Preview do arquivo recém-escolhido é um object URL local — revoga o
// anterior sempre que troca (novo arquivo, ou limpo de volta pra `null`)
// e no desmonte, pra não vazar memória.
watch(model, () => {
  if (pickedPreviewUrl.value) {
    URL.revokeObjectURL(pickedPreviewUrl.value);
    pickedPreviewUrl.value = '';
  }
  // Preview só de imagem (um PDF num <img> aparecia quebrado).
  if (model.value?.type?.startsWith('image/')) {
    pickedPreviewUrl.value = URL.createObjectURL(model.value);
  } else if (!model.value) {
    // Limpo por fora (ex.: a tela zerou o `v-model` depois do upload): sem isso, escolher o mesmo arquivo de
    // novo não dispararia `change` (ver `resetNativeInput`).
    resetNativeInput();
  }
});

onBeforeUnmount(() => {
  if (pickedPreviewUrl.value) URL.revokeObjectURL(pickedPreviewUrl.value);
});
</script>

<template>
  <div class="e-file-input">
    <label v-if="label" class="e-file-input__label">
      {{ label }}<span v-if="required" class="e-file-input__required" aria-hidden="true">*</span>
    </label>

    <input
      :id="id"
      ref="inputRef"
      type="file"
      class="e-file-input__native"
      :accept="accept"
      :disabled="isDisabled"
      v-bind="$attrs"
      @change="onNativeChange"
      @click.stop
    />

    <div
      v-if="variant === 'dropzone'"
      class="e-file-input__drop"
      :class="{
        'e-file-input__drop--circle': circle,
        'e-file-input__drop--dragging': isDragging,
        'e-file-input__drop--disabled': isDisabled,
        'e-file-input__drop--preview': showPreview,
        'e-file-input__drop--row': showRow,
        'e-file-input__drop--filled': showRow && !!model,
        'e-file-input__drop--error': !!(error || internalError),
      }"
      :style="sizeStyle"
      role="button"
      tabindex="0"
      :aria-label="
        showRow
          ? model
            ? `${model.name}, ${formatFileSize(model.size)}. Escolher outro arquivo`
            : label || placeholder
          : undefined
      "
      :aria-disabled="isDisabled"
      :aria-describedby="id && (error || internalError || help) ? `${id}-message` : undefined"
      @click="triggerPick"
      @keydown.enter.prevent="triggerPick"
      @keydown.space.prevent="triggerPick"
      @dragover.prevent="() => !isDisabled && (isDragging = true)"
      @dragleave.prevent="isDragging = false"
      @drop.prevent="onDrop"
    >
      <!-- Linha: arquivo que não tem preview (PDF etc., ou qualquer um no `compact`), ou o `compact` vazio. -->
      <template v-if="showRow">
        <span class="e-file-input__row-icon" aria-hidden="true">
          <EIcon :icon="model ? fileIcon : 'upload_file'" size="small" />
        </span>
        <span class="e-file-input__row-text">
          <template v-if="model">
            <span class="e-file-input__row-name">{{ model.name }}</span>
            <span class="e-file-input__row-meta">{{ formatFileSize(model.size) }}</span>
          </template>
          <template v-else>
            <span class="e-file-input__row-name">{{ placeholder }}</span>
            <span v-if="computedHint" class="e-file-input__row-meta">{{ computedHint }}</span>
          </template>
        </span>
        <button
          v-if="model && !isDisabled && !loading"
          type="button"
          class="e-file-input__row-clear"
          aria-label="Cancelar arquivo escolhido"
          @click.stop="clearSelection"
          @keydown.stop
        >
          <EIcon icon="close" size="small" />
        </button>
      </template>

      <template v-else-if="showPreview">
        <img :src="previewSrc" class="e-file-input__preview-img" alt="Pré-visualização do arquivo selecionado" />
        <div class="e-file-input__overlay">
          <EIcon icon="edit" size="small" />
        </div>
        <button
          v-if="model && !isDisabled && !loading"
          type="button"
          class="e-file-input__clear"
          aria-label="Cancelar arquivo escolhido"
          @click.stop="clearSelection"
        >
          <EIcon icon="close" size="small" />
        </button>
      </template>

      <template v-else>
        <EIcon icon="cloud_upload" :size="circle ? 'medium' : 'large'" class="e-file-input__icon" />
        <template v-if="!circle">
          <p class="e-file-input__text">{{ placeholder }}</p>
          <p v-if="computedHint" class="e-file-input__hint">{{ computedHint }}</p>
        </template>
      </template>

      <span
        v-if="progress !== null"
        class="e-file-input__progress"
        role="progressbar"
        aria-valuemin="0"
        aria-valuemax="100"
        :aria-valuenow="Math.round(progress)"
        :aria-label="model ? `Enviando ${model.name}` : 'Enviando'"
      >
        <span :style="{ width: progressWidth }" />
      </span>

      <div v-if="loading" class="e-file-input__loading">
        <EIcon icon="progress_activity" class="e-file-input__spinner" />
      </div>
    </div>

    <div v-else class="e-file-input__button-row">
      <EButton
        type="secondary"
        outlined
        prepend-icon="attach_file"
        :label="model ? model.name : buttonLabel"
        :disabled="isDisabled"
        :loading="loading"
        @click="triggerPick"
      />
      <button
        v-if="model && !isDisabled && !loading"
        type="button"
        class="e-file-input__clear-chip"
        aria-label="Cancelar arquivo escolhido"
        @click="clearSelection"
      >
        <EIcon icon="close" size="small" />
      </button>
    </div>

    <EFieldMessage :id="id" :error="error || internalError" :help="help" :disabled="isDisabled" />
  </div>
</template>

<style lang="scss" scoped>
.e-file-input__label {
  display: block;
  margin-bottom: var(--e-space-2);
  font-size: var(--e-font-size-sm);
  font-weight: var(--e-font-weight-medium);
  color: var(--e-color-text);
}

.e-file-input__required {
  color: var(--e-color-danger);
  margin-left: 2px;
}

.e-file-input__native {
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

.e-file-input__drop {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--e-space-1);
  width: 100%;
  min-height: 160px;
  padding: var(--e-space-6);
  box-sizing: border-box;
  overflow: hidden;
  background: var(--e-color-surface-hover);
  border: 1.5px dashed var(--e-color-border-strong);
  border-radius: var(--e-radius-lg);
  color: var(--e-color-text-secondary);
  cursor: pointer;
  transition:
    border-color var(--e-transition-base),
    background var(--e-transition-base);

  &:hover,
  &:focus-visible {
    border-color: var(--e-color-primary-border);
    background: var(--e-color-primary-subtle);
  }

  &:focus-visible {
    outline: 2px solid var(--e-color-primary-border);
    outline-offset: 2px;
  }

  &--dragging {
    border-color: var(--e-color-primary);
    background: var(--e-color-primary-subtle);
  }

  &--error {
    border-color: var(--e-color-danger);
  }

  &--disabled {
    cursor: not-allowed;
    opacity: 0.6;

    &:hover {
      border-color: var(--e-color-border-strong);
      background: var(--e-color-surface-hover);
    }
  }

  &--preview {
    padding: 0;
    border-style: solid;
  }

  &--circle {
    min-height: 0;
    padding: 0;
    border-radius: var(--e-radius-full);
    flex-shrink: 0;
  }
}

.e-file-input__icon {
  color: var(--e-color-text-disabled);
}

.e-file-input__text {
  margin: var(--e-space-2) 0 0;
  font-size: var(--e-font-size-sm);
  text-align: center;
}

.e-file-input__hint {
  margin: 0;
  font-size: var(--e-font-size-xs);
  color: var(--e-color-text-disabled);
}

.e-file-input__preview-img {
  width: 100%;
  height: 100%;
  min-height: 160px;
  object-fit: cover;
  display: block;
}

.e-file-input__drop--circle .e-file-input__preview-img {
  min-height: 0;
}

.e-file-input__overlay {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgb(0 0 0 / 0%);
  color: #fff;
  opacity: 0;
  transition:
    opacity var(--e-transition-base),
    background var(--e-transition-base);
}

.e-file-input__drop:hover .e-file-input__overlay {
  background: rgb(0 0 0 / 40%);
  opacity: 1;
}

.e-file-input__clear {
  position: absolute;
  top: var(--e-space-2);
  right: var(--e-space-2);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border: none;
  border-radius: var(--e-radius-full);
  background: rgb(0 0 0 / 55%);
  color: #fff;
  cursor: pointer;

  &:hover {
    background: rgb(0 0 0 / 75%);
  }

  &:focus-visible {
    outline: 2px solid #fff;
    outline-offset: 1px;
  }
}

.e-file-input__loading {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgb(0 0 0 / 35%);
  color: #fff;
}

.e-file-input__spinner {
  animation: e-file-input-spin 0.8s linear infinite;
}

@keyframes e-file-input-spin {
  to {
    transform: rotate(360deg);
  }
}

// Linha (arquivo sem preview, ou `compact`): área baixa, conteúdo em linha à esquerda.
.e-file-input__drop--row {
  flex-direction: row;
  justify-content: flex-start;
  gap: var(--e-space-3);
  min-height: 64px;
  padding: var(--e-space-3) var(--e-space-4);
}

// Com arquivo: vira a linha dele (borda sólida, fundo da superfície); desabilitada (ex.: enviando) não apaga,
// o progresso continua legível.
.e-file-input__drop--filled {
  border-style: solid;
  border-color: var(--e-color-border);
  background: var(--e-color-surface);

  &:hover,
  &:focus-visible {
    border-color: var(--e-color-border-strong);
    background: var(--e-color-surface);
  }

  &.e-file-input__drop--disabled {
    opacity: 1;

    &:hover {
      border-color: var(--e-color-border);
      background: var(--e-color-surface);
    }
  }
}

.e-file-input__row-icon {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: var(--e-radius-md);
  background: var(--e-color-primary-subtle);
  color: var(--e-color-primary);
}

.e-file-input__row-text {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.e-file-input__row-name {
  overflow: hidden;
  font-size: var(--e-font-size-sm);
  font-weight: var(--e-font-weight-medium);
  color: var(--e-color-text);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.e-file-input__row-meta {
  font-size: var(--e-font-size-xs);
  font-variant-numeric: tabular-nums;
  color: var(--e-color-text-secondary);
}

.e-file-input__row-clear {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border: none;
  border-radius: var(--e-radius-full);
  background: none;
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

.e-file-input__progress {
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  height: 3px;
  background: var(--e-color-border);

  > span {
    display: block;
    height: 100%;
    background: var(--e-color-primary);
    transition: width 0.2s linear;
  }
}

@media (prefers-reduced-motion: reduce) {
  .e-file-input__progress > span {
    transition: none;
  }
}

.e-file-input__button-row {
  display: flex;
  align-items: center;
  gap: var(--e-space-2);
}

.e-file-input__clear-chip {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border: 1px solid var(--e-color-border);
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
</style>
