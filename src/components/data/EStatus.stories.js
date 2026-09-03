import EStatus from './EStatus.vue';

/** @type { import('@storybook/vue3-vite').Meta<typeof EStatus> } */
export default {
  title: 'Components/Data/EStatus',
  component: EStatus,
  tags: ['autodocs'],
  argTypes: {
    value: { control: 'boolean' },
    trueLabel: { control: 'text' },
    falseLabel: { control: 'text' },
  },
  args: {
    value: true,
    trueLabel: 'Ativo',
    falseLabel: 'Inativo',
  },
};

export const Playground = {};

/** Os dois estados lado a lado. */
export const States = {
  render: () => ({
    components: { EStatus },
    template: `
      <div style="display: flex; gap: 12px;">
        <EStatus :value="true" />
        <EStatus :value="false" />
      </div>
    `,
  }),
};
