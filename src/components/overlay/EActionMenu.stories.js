import EActionMenu from './EActionMenu.vue';

const ITEMS = [
  { label: 'Copiar ID', icon: 'content_copy', onClick: () => {} },
  { divider: true },
  { label: 'Clonar', icon: 'file_copy', onClick: () => {} },
  { label: 'Ver histórico', icon: 'history', onClick: () => {} },
  { label: 'Sem permissão', icon: 'lock', disabled: true, disabledReason: 'Você não tem permissão', onClick: () => {} },
  { divider: true },
  { label: 'Arquivar', icon: 'archive', danger: true, onClick: () => {} },
];

/** @type { import('@storybook/vue3-vite').Meta<typeof EActionMenu> } */
export default {
  title: 'Components/Overlay/EActionMenu',
  component: EActionMenu,
  tags: ['autodocs'],
  argTypes: {
    title: { control: 'text' },
    label: { control: 'text' },
    icon: { control: 'text' },
    disabled: { control: 'boolean' },
    buttonLabel: { control: 'text' },
    buttonIcon: { control: 'text' },
  },
  args: {
    items: ITEMS,
    title: 'Ações',
    label: 'Mais ações',
    icon: 'more_horiz',
    disabled: false,
  },
  render: (args) => ({
    components: { EActionMenu },
    setup: () => ({ args }),
    template: `
      <div style="display: flex; justify-content: center; padding: 48px 32px 280px;">
        <EActionMenu v-bind="args" />
      </div>
    `,
  }),
};

export const Playground = {};

/** Sem título — só os itens. */
export const SemTitulo = {
  args: { title: '' },
};

/** Com `button-label`: botão com texto e seta, pras ações da página (ex.: no `#actions` do `EHeader`). */
export const ComTexto = {
  args: { buttonLabel: 'Ações', buttonIcon: 'bolt', title: '' },
};

/** Perto da borda de baixo da janela, o menu abre pra cima. */
export const AbrindoParaCima = {
  render: (args) => ({
    components: { EActionMenu },
    setup: () => ({ args }),
    template: `
      <div style="display: flex; justify-content: flex-end; align-items: flex-end; height: 90vh; padding: 16px;">
        <EActionMenu v-bind="args" />
      </div>
    `,
  }),
};
