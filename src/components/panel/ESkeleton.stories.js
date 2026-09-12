import ESkeleton from './ESkeleton.vue';

/** @type { import('@storybook/vue3-vite').Meta<typeof ESkeleton> } */
export default {
  title: 'Components/Panel/ESkeleton',
  component: ESkeleton,
  tags: ['autodocs'],
  argTypes: {
    width: { control: 'text' },
    height: { control: 'text' },
    circle: { control: 'boolean' },
    radius: { control: 'text' },
  },
  args: {
    width: '240px',
    height: '1rem',
    circle: false,
    radius: '',
  },
};

export const Playground = {};

export const Circulo = {
  args: { circle: true, width: '48px', height: '48px' },
};

/** Empilhando algumas peças pra montar o formato de um card real. */
export const FormatoDeCard = {
  render: () => ({
    components: { ESkeleton },
    template: `
      <div style="display: flex; flex-direction: column; gap: 12px; max-width: 320px;">
        <div style="display: flex; align-items: center; gap: 12px;">
          <ESkeleton circle width="40px" height="40px" />
          <ESkeleton height="0.875rem" width="55%" />
        </div>
        <ESkeleton height="1rem" width="92%" />
        <ESkeleton height="1rem" width="78%" />
        <ESkeleton height="1rem" width="85%" />
      </div>
    `,
  }),
};
