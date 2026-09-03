import ECard from './ECard.vue';

/** @type { import('@storybook/vue3-vite').Meta<typeof ECard> } */
export default {
  title: 'Components/Panel/ECard',
  component: ECard,
  tags: ['autodocs'],
  argTypes: {
    loading: { control: 'boolean' },
    transparent: { control: 'boolean' },
  },
  args: {
    loading: false,
    transparent: false,
  },
  render: (args) => ({
    components: { ECard },
    setup: () => ({ args }),
    template: `
      <ECard v-bind="args" style="max-width: 400px;">
        <p style="margin: 0;">Conteúdo do card.</p>
        <template #footer>
          <div style="display: flex; justify-content: flex-end;">Rodapé</div>
        </template>
      </ECard>
    `,
  }),
};

export const Playground = {};

/** Enquanto `loading`, o conteúdo e o rodapé somem e aparece um spinner no lugar. */
export const Loading = {
  args: { loading: true },
};

export const Transparent = {
  args: { transparent: true },
};
