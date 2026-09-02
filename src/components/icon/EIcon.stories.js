import EIcon from './EIcon.vue';

/** @type { import('@storybook/vue3-vite').Meta<typeof EIcon> } */
export default {
  title: 'Components/EIcon',
  component: EIcon,
  tags: ['autodocs'],
  argTypes: {
    icon: { control: 'text' },
    size: {
      control: 'select',
      options: ['small', 'medium', 'large'],
    },
    color: { control: 'color' },
  },
  args: {
    icon: 'search',
    size: 'medium',
    color: '',
  },
};

export const Playground = {};

/** Os três tamanhos disponíveis via `size`. */
export const Sizes = {
  render: (args) => ({
    components: { EIcon },
    setup: () => ({ args }),
    template: `
      <div style="display: flex; align-items: center; gap: 16px;">
        <EIcon v-bind="args" size="small" />
        <EIcon v-bind="args" size="medium" />
        <EIcon v-bind="args" size="large" />
      </div>
    `,
  }),
};

/** Sem `color`, o ícone herda a cor do elemento pai (`currentColor`). Com `color`, usa a cor passada. */
export const Colors = {
  render: () => ({
    components: { EIcon },
    template: `
      <div style="display: flex; align-items: center; gap: 16px; font-size: 32px;">
        <EIcon icon="search" />
        <EIcon icon="favorite" color="var(--e-color-danger)" />
        <EIcon icon="check_circle" color="var(--e-color-success)" />
        <EIcon icon="settings" color="var(--e-color-secondary)" />
      </div>
    `,
  }),
};
