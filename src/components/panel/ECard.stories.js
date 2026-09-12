import ECard from './ECard.vue';
import ESkeleton from './ESkeleton.vue';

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

/** Enquanto `loading`, o conteúdo e o rodapé somem e aparecem placeholders em skeleton no lugar. */
export const Loading = {
  args: { loading: true },
};

/** Slot `#skeleton` customizado — desenha um formato específico pro conteúdo real que vai aparecer. */
export const LoadingComSkeletonCustomizado = {
  args: { loading: true },
  render: (args) => ({
    components: { ECard, ESkeleton },
    setup: () => ({ args }),
    template: `
      <ECard v-bind="args" style="max-width: 400px;">
        <template #skeleton>
          <div style="display: flex; align-items: center; gap: 12px;">
            <ESkeleton circle width="40px" height="40px" />
            <ESkeleton height="0.875rem" width="50%" />
          </div>
          <ESkeleton height="1rem" width="100%" />
        </template>
        <p style="margin: 0;">Conteúdo do card.</p>
        <template #footer>
          <div style="display: flex; justify-content: flex-end;">Rodapé</div>
        </template>
      </ECard>
    `,
  }),
};

export const Transparent = {
  args: { transparent: true },
};
