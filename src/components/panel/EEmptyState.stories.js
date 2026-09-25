import EEmptyState from './EEmptyState.vue';
import EButton from '../button/EButton.vue';

/** @type { import('@storybook/vue3-vite').Meta<typeof EEmptyState> } */
export default {
  title: 'Components/Panel/EEmptyState',
  component: EEmptyState,
  tags: ['autodocs'],
  argTypes: {
    icon: { control: 'text' },
    title: { control: 'text' },
    description: { control: 'text' },
  },
  args: {
    icon: 'inbox',
    title: 'Nada por aqui',
    description: 'Quando houver itens, eles aparecem nesta lista.',
  },
  render: (args) => ({
    components: { EEmptyState },
    setup: () => ({ args }),
    template: `<div style="max-width: 360px;"><EEmptyState v-bind="args" /></div>`,
  }),
};

export const Playground = {};

/** Um "vazio bom": nenhuma pendência é uma boa notícia, então o ícone e o texto pedem um tom positivo. */
export const VazioBom = {
  args: { icon: 'check_circle', title: 'Nenhum aluno em risco', description: 'Todos treinaram nos últimos 7 dias.' },
};

/** O slot padrão recebe a ação principal. */
export const ComAcao = {
  render: (args) => ({
    components: { EEmptyState, EButton },
    setup: () => ({ args }),
    template: `
      <div style="max-width: 360px;">
        <EEmptyState v-bind="args"><EButton label="Novo treino" prepend-icon="add" /></EEmptyState>
      </div>
    `,
  }),
};

export const SoTitulo = {
  args: { icon: '', description: '' },
};
