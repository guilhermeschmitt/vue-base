import EViewButton from './EViewButton.vue';

/** @type { import('@storybook/vue3-vite').Meta<typeof EViewButton> } */
export default {
  title: 'Components/Button/EViewButton',
  component: EViewButton,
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

/** Sem permissão — fica desabilitado, mas continua visível. */
export const SemPermissao = {
  args: {
    permission: false,
  },
};
