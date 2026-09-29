import EFileInput from './EFileInput.vue';

/** @type { import('@storybook/vue3-vite').Meta<typeof EFileInput> } */
export default {
  title: 'Components/EFileInput',
  component: EFileInput,
  tags: ['autodocs'],
  argTypes: {
    variant: {
      control: 'select',
      options: ['dropzone', 'button'],
    },
    label: { control: 'text' },
    required: { control: 'boolean' },
    error: { control: 'text' },
    help: { control: 'text' },
    disabled: { control: 'boolean' },
    accept: { control: 'text' },
    maxSize: { control: 'number' },
    hint: { control: 'text' },
    preview: { control: 'text' },
    circle: { control: 'boolean' },
    size: { control: 'number' },
    buttonLabel: { control: 'text' },
    loading: { control: 'boolean' },
  },
  args: {
    variant: 'dropzone',
    label: 'Arquivo',
    required: false,
    error: '',
    help: '',
    disabled: false,
    accept: 'image/*',
    maxSize: 5 * 1024 * 1024,
    hint: '',
    preview: '',
    circle: false,
    size: 96,
    buttonLabel: 'Escolher arquivo',
    loading: false,
  },
};

/** Mexa nos controles abaixo pra ver cada propriedade do EFileInput em ação. */
export const Playground = {};

/** As duas variantes: `dropzone` (arraste-e-solte, com texto/hint) e `button` (só um EButton). */
export const Variants = {
  render: (args) => ({
    components: { EFileInput },
    setup: () => ({ args }),
    template: `
      <div style="display: flex; gap: 32px; align-items: flex-start;">
        <EFileInput v-bind="args" variant="dropzone" label="Dropzone" style="width: 280px;" />
        <EFileInput v-bind="args" variant="button" label="Botão" />
      </div>
    `,
  }),
};

/** `circle` + `size`, pensado pra avatar — combine com `preview` pra mostrar uma imagem já existente. */
export const AvatarCircular = {
  args: {
    label: 'Foto de perfil',
    circle: true,
    size: 96,
    preview: 'https://i.pravatar.cc/300',
  },
};

/** `loading` externo (o componente não sabe fazer upload sozinho) — mostra um spinner por cima. */
export const Loading = {
  args: {
    circle: true,
    size: 96,
    preview: 'https://i.pravatar.cc/300',
    loading: true,
  },
};

/** Erro de validação (tipo/tamanho) aparece sozinho, sem precisar de uma prop `error` externa. */
export const ValidationError = {
  args: {
    accept: 'image/*',
    maxSize: 1024,
    error: '',
    help: 'Escolha um arquivo maior que 1 KB pra ver o erro de validação.',
  },
};

/** `compact`: dropzone de uma linha pra anexos (qualquer tipo, sem preview). Com arquivo vira a linha dele; `progress` desenha o envio na borda de baixo. */
export const Compact = {
  args: {
    compact: true,
    accept: 'image/*,application/pdf',
    maxSize: 10 * 1024 * 1024,
    placeholder: 'Drop an image or PDF here, or choose a file',
    hint: 'Up to 10 MB',
  },
};

/** Enviando: `progress` (0–100) controlado por quem faz o upload. Escolha um arquivo pra ver a barra. */
export const CompactUploading = {
  args: {
    compact: true,
    progress: 45,
    loading: true,
  },
};

/** `type-error-message`/`size-error-message` trocam os textos do erro de validação interno (ex.: tela em inglês). */
export const CustomMessages = {
  args: {
    variant: 'button',
    buttonLabel: 'Choose file',
    accept: 'image/*,application/pdf',
    maxSize: 1024,
    typeErrorMessage: 'Only images or PDF files.',
    sizeErrorMessage: 'The file must be at most 1 KB.',
    help: 'Pick a file larger than 1 KB to see the message.',
  },
};

/** `error` externo (ex.: vindo do `yup`) tem prioridade sobre o erro de validação interno. */
export const ExternalError = {
  args: {
    error: 'Este campo é obrigatório.',
  },
};

/** `disabled` bloqueia clique, drag-and-drop e o botão de limpar. */
export const Disabled = {
  args: {
    disabled: true,
    preview: 'https://i.pravatar.cc/300',
  },
};
