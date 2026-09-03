import EDeleteButton from './EDeleteButton.vue';
import EModalContainer from '../overlay/EModalContainer.vue';

/**
 * Clicar no botão abre o modal de confirmação (`useModal().onDelete()`) —
 * por isso o `EModalContainer` é montado junto aqui embaixo (numa app real,
 * ele já existe uma vez perto da raiz, ver `ELayout`).
 * @type { import('@storybook/vue3-vite').Meta<typeof EDeleteButton> }
 */
export default {
  title: 'Components/Button/EDeleteButton',
  component: EDeleteButton,
  tags: ['autodocs'],
  argTypes: {
    permission: { control: 'boolean' },
    disabled: { control: 'boolean' },
    disabledReason: { control: 'text' },
    onConfirm: { action: 'confirm' },
  },
  args: {
    id: 1,
    permission: true,
    disabled: false,
    confirmTitle: 'Excluir registro?',
    confirmMessage: 'Essa ação não pode ser desfeita.',
  },
  render: (args) => ({
    components: { EDeleteButton, EModalContainer },
    setup: () => ({ args }),
    template: `
      <div>
        <EDeleteButton v-bind="args" @confirm="args.onConfirm" />
        <EModalContainer />
      </div>
    `,
  }),
};

export const Playground = {};
