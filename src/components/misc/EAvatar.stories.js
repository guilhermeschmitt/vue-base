import EAvatar from './EAvatar.vue';

/** @type { import('@storybook/vue3-vite').Meta<typeof EAvatar> } */
export default {
  title: 'Components/Misc/EAvatar',
  component: EAvatar,
  tags: ['autodocs'],
  argTypes: {
    name: { control: 'text' },
    src: { control: 'text' },
    size: { control: 'select', options: ['small', 'medium', 'large', 'xlarge'] },
    label: { control: 'text' },
  },
  args: {
    name: 'Bruna Rocha',
    size: 'medium',
  },
};

export const Playground = {};

export const Team = {
  render: () => ({
    components: { EAvatar },
    setup: () => ({ names: ['Bruna Rocha', 'Guilherme Schmitt', 'João Silva', 'Ana', 'Carla Mendes', 'Pedro Alves'] }),
    template: '<div style="display:flex;gap:8px"><EAvatar v-for="name in names" :key="name" :name="name" /></div>',
  }),
};
