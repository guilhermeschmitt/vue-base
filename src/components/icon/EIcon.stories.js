import EIcon from './EIcon.vue';

/** @type { import('@storybook/vue3-vite').Meta<typeof EIcon> } */
export default {
  title: 'Components/EIcon',
  component: EIcon,
  tags: ['autodocs'],
  argTypes: {
    icon: { control: 'text' },
  },
  args: {
    icon: 'search',
  },
};

export const Playground = {};

/** O ícone herda `color` e `font-size` do elemento pai. */
export const Examples = {
  render: () => ({
    components: { EIcon },
    template: `
      <div style="display: flex; align-items: center; gap: 16px; font-size: 32px;">
        <EIcon icon="search" />
        <EIcon icon="favorite" style="color: var(--e-color-danger);" />
        <EIcon icon="check_circle" style="color: var(--e-color-success);" />
        <EIcon icon="settings" />
      </div>
    `,
  }),
};
