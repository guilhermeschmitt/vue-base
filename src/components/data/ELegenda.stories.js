import ELegenda from './ELegenda.vue';

/** @type { import('@storybook/vue3-vite').Meta<typeof ELegenda> } */
export default {
  title: 'Components/Data/ELegenda',
  component: ELegenda,
  tags: ['autodocs'],
  args: {
    legenda: [{ label: 'Nunca participou do comitê' }],
  },
};

export const Playground = {};

/** Vários itens, cada um com sua cor. */
export const MultiploComCores = {
  args: {
    legenda: [
      { label: 'Pendente', color: 'var(--e-color-warning)' },
      { label: 'Atrasado', color: 'var(--e-color-danger)' },
      { label: 'Em dia', color: 'var(--e-color-success)' },
    ],
  },
};
