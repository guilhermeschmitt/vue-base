import EStatusBadge from './EStatusBadge.vue';

const options = [
  { label: 'Pendente', value: 'PENDING', color: 'var(--e-color-warning)' },
  { label: 'Aprovado', value: 'APPROVED', color: 'var(--e-color-success)' },
  { label: 'Rejeitado', value: 'REJECTED', color: 'var(--e-color-danger)' },
];

/** @type { import('@storybook/vue3-vite').Meta<typeof EStatusBadge> } */
export default {
  title: 'Components/Data/EStatusBadge',
  component: EStatusBadge,
  tags: ['autodocs'],
  args: {
    value: 'APPROVED',
    options,
  },
};

export const Playground = {};

export const Pendente = {
  args: { value: 'PENDING' },
};

export const Rejeitado = {
  args: { value: 'REJECTED' },
};

/** `value` não bate com nenhuma opção — cai no badge neutro com o valor cru dentro. */
export const SemCorrespondencia = {
  args: { value: 'CANCELLED' },
};
