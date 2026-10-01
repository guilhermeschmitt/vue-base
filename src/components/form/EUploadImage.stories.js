import EUploadImage from './EUploadImage.vue';

/** @type { import('@storybook/vue3-vite').Meta<typeof EUploadImage> } */
export default {
  title: 'Components/EUploadImage',
  component: EUploadImage,
  tags: ['autodocs'],
  argTypes: {
    label: { control: 'text' },
    required: { control: 'boolean' },
    error: { control: 'text' },
    help: { control: 'text' },
    disabled: { control: 'boolean' },
    accept: { control: 'text' },
    maxSize: { control: 'number' },
    preview: { control: 'text' },
    size: { control: 'select', options: ['small', 'medium', 'large'] },
    orientation: { control: 'select', options: ['horizontal', 'vertical'] },
    crop: { control: 'boolean' },
    cropAspectRatio: { control: 'number' },
    loading: { control: 'boolean' },
    removablePreview: { control: 'boolean' },
    placeholder: { control: 'text' },
    hideDetails: { control: 'boolean' },
  },
  args: {
    label: 'Imagem',
    required: false,
    error: '',
    help: '',
    disabled: false,
    accept: 'image/*',
    maxSize: 5 * 1024 * 1024,
    preview: '',
    size: 'medium',
    orientation: 'horizontal',
    crop: false,
    cropAspectRatio: 1,
    loading: false,
    removablePreview: false,
    placeholder: '',
    hideDetails: false,
  },
};

/** Mexa nos controles abaixo pra ver cada propriedade do EUploadImage em ação. */
export const Playground = {};

/**
 * `crop` habilita o recorte (num `EModal`) antes de confirmar a escolha —
 * `cropAspectRatio="1"` trava a área de recorte num quadrado, pensado pra
 * avatar. Escolha um arquivo pra ver o fluxo completo.
 */
export const ComCrop = {
  args: {
    label: 'Foto de perfil',
    crop: true,
    cropAspectRatio: 1,
    preview: 'https://i.pravatar.cc/300',
  },
};

/** `cropAspectRatio` pode ser qualquer proporção — aqui, uma capa 16:9. */
export const CropCapa = {
  args: {
    label: 'Imagem de capa',
    crop: true,
    cropAspectRatio: 16 / 9,
  },
};

/** As duas orientações: miniatura ao lado do texto, ou em cima dele ocupando a largura toda. */
export const Orientacao = {
  render: (args) => ({
    components: { EUploadImage },
    setup: () => ({ args }),
    template: `
      <div style="display: flex; gap: 32px; align-items: flex-start;">
        <EUploadImage v-bind="args" orientation="horizontal" label="Horizontal" preview="https://i.pravatar.cc/300" />
        <EUploadImage v-bind="args" orientation="vertical" label="Vertical" style="width: 220px;" preview="https://i.pravatar.cc/300" />
      </div>
    `,
  }),
};

/** Os três tamanhos de miniatura. */
export const Tamanhos = {
  render: (args) => ({
    components: { EUploadImage },
    setup: () => ({ args }),
    template: `
      <div style="display: flex; gap: 32px; align-items: flex-start;">
        <EUploadImage v-bind="args" size="small" label="Small" preview="https://i.pravatar.cc/300" />
        <EUploadImage v-bind="args" size="medium" label="Medium" preview="https://i.pravatar.cc/300" />
        <EUploadImage v-bind="args" size="large" label="Large" preview="https://i.pravatar.cc/300" />
      </div>
    `,
  }),
};

/** `loading` externo (o componente não sabe fazer upload sozinho) — mostra um spinner por cima da miniatura. */
/**
 * `removable-preview` — o X aparece também pra imagem já salva e emite `remove-preview` (aqui só limpa o
 * `preview`; numa tela de verdade, a app confirma e apaga na API antes).
 */
export const PreviewRemovivel = {
  render: (args) => ({
    components: { EUploadImage },
    setup: () => ({ args }),
    template: `
      <EUploadImage
        v-bind="args"
        style="max-width: 360px"
        @update:modelValue="args.modelValue = $event"
        @remove-preview="args.preview = ''"
      />
    `,
  }),
  args: { preview: 'https://i.pravatar.cc/300', removablePreview: true },
};

/** `hide-details` + `placeholder` — só a miniatura, sem label: vazio mostra "Logo" dentro dela; com imagem, só a imagem. */
export const SoMiniatura = {
  render: (args) => ({
    components: { EUploadImage },
    setup: () => ({ args }),
    template: `
      <div style="display: flex; gap: 16px">
        <EUploadImage v-bind="args" style="width: 8rem" @update:modelValue="args.modelValue = $event" />
        <EUploadImage v-bind="args" preview="https://i.pravatar.cc/300" style="width: 8rem" />
      </div>
    `,
  }),
  args: { label: '', placeholder: 'Logo', orientation: 'vertical', hideDetails: true },
};

export const Loading = {
  args: {
    preview: 'https://i.pravatar.cc/300',
    loading: true,
  },
};

/** Erro de validação (tipo/tamanho) aparece sozinho, sem precisar de uma prop `error` externa. */
export const ValidationError = {
  args: {
    maxSize: 1024,
    help: 'Escolha uma imagem maior que 1 KB pra ver o erro de validação.',
  },
};

/** `error` externo (ex.: vindo do `yup`) tem prioridade sobre o erro de validação interno. */
export const ExternalError = {
  args: {
    error: 'Este campo é obrigatório.',
  },
};

/** `disabled` bloqueia clique e os botões de ação. */
export const Disabled = {
  args: {
    disabled: true,
    preview: 'https://i.pravatar.cc/300',
  },
};
