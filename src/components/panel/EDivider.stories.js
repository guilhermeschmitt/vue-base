import EDivider from './EDivider.vue';

/** @type { import('@storybook/vue3-vite').Meta<typeof EDivider> } */
export default {
  title: 'Components/Panel/EDivider',
  component: EDivider,
  tags: ['autodocs'],
  render: () => ({
    components: { EDivider },
    template: `
      <div style="max-width: 320px;">
        <p style="margin: 0 0 12px;">Texto acima</p>
        <EDivider />
        <p style="margin: 12px 0 0;">Texto abaixo</p>
      </div>
    `,
  }),
};

export const Playground = {};
