import ESubHeader from './ESubHeader.vue';

/** @type { import('@storybook/vue3-vite').Meta<typeof ESubHeader> } */
export default {
  title: 'Components/Misc/ESubHeader',
  component: ESubHeader,
  tags: ['autodocs'],
  argTypes: {
    title: { control: 'text' },
  },
  args: {
    title: 'Dados do usuário',
  },
};

export const Playground = {};
