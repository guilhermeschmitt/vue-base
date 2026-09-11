import EInputWrapper from './EInputWrapper.vue';

/**
 * EInputWrapper ainda não tem nenhum input concreto (EInputText etc.)
 * construído em cima dele — essas stories usam um `<input>` nativo simples
 * no slot padrão só para demonstrar a moldura (label/erro/ajuda/desabilitado)
 * isoladamente.
 *
 * @type { import('@storybook/vue3-vite').Meta<typeof EInputWrapper> }
 */
export default {
  title: 'Components/EInputWrapper',
  component: EInputWrapper,
  tags: ['autodocs'],
  argTypes: {
    id: { control: 'text' },
    label: { control: 'text' },
    required: { control: 'boolean' },
    error: { control: 'text' },
    help: { control: 'text' },
    disabled: { control: 'boolean' },
    loading: { control: 'boolean' },
  },
  args: {
    id: 'username',
    label: 'Username',
    required: false,
    error: '',
    help: '',
    disabled: false,
    loading: false,
  },
  render: (args) => ({
    components: { EInputWrapper },
    setup: () => ({ args }),
    template: `
      <EInputWrapper v-bind="args" style="max-width: 320px;">
        <template #default="{ describedBy, invalid }">
          <input
            :id="args.id"
            type="text"
            placeholder="Enter text"
            :disabled="args.disabled"
            :aria-describedby="describedBy"
            :aria-invalid="invalid"
          />
        </template>
      </EInputWrapper>
    `,
  }),
};

/** Estado padrão, sem erro nem ajuda. */
export const Playground = {};

/** `required` acrescenta o "*" vermelho ao lado do label. */
export const Required = {
  args: {
    required: true,
  },
};

/** `help` some quando `error` está preenchido. */
export const WithHelp = {
  args: {
    help: 'Enter your username to reset your password.',
  },
};

/** Label e borda ficam vermelhos; a mensagem substitui o `help`. */
export const WithError = {
  args: {
    error: 'This username is already taken.',
    help: 'Enter your username to reset your password.',
  },
};

/** A caixa fica com o visual neutro e o `error`, se houver, não é exibido. */
export const Disabled = {
  args: {
    disabled: true,
    error: 'This username is already taken.',
  },
};

/** Spinner dentro da caixa — usado, por exemplo, pelo `EAddress` enquanto busca o CEP. */
export const Loading = {
  args: {
    loading: true,
  },
};
