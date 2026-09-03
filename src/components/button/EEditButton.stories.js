import EEditButton from './EEditButton.vue';

/** @type { import('@storybook/vue3-vite').Meta<typeof EEditButton> } */
export default {
  title: 'Components/Button/EEditButton',
  component: EEditButton,
  tags: ['autodocs'],
  argTypes: {
    permission: { control: 'boolean' },
    disabled: { control: 'boolean' },
    disabledReason: { control: 'text' },
  },
  args: {
    permission: true,
    disabled: false,
    params: { id: 1 },
  },
};

export const Playground = {};

/** Desabilitado por regra de negócio (ex.: registro bloqueado) — o motivo vira `title` nativo do botão. */
export const Desabilitado = {
  args: {
    disabled: true,
    disabledReason: 'Registro bloqueado para edição.',
  },
};
