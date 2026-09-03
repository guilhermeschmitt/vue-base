import EHeader from './EHeader.vue';

/** @type { import('@storybook/vue3-vite').Meta<typeof EHeader> } */
export default {
  title: 'Components/Misc/EHeader',
  component: EHeader,
  tags: ['autodocs'],
  argTypes: {
    title: { control: 'text' },
    subTitle: { control: 'text' },
    section: { control: 'text' },
    withBackLink: { control: 'boolean' },
    createRoute: { control: 'text' },
    buttonLabel: { control: 'text' },
    createPermission: { control: 'boolean' },
  },
  args: {
    title: 'Usuários',
    subTitle: '',
    section: '',
    withBackLink: false,
    createRoute: '',
    buttonLabel: 'Adicionar',
    createPermission: true,
  },
};

export const Playground = {};

export const Completo = {
  args: {
    section: 'Administração',
    title: 'Usuários',
    subTitle: 'Gerencie os usuários com acesso ao sistema',
    withBackLink: true,
    createRoute: 'home',
    buttonLabel: 'Novo usuário',
  },
};

/** `createPermission: false` esconde o botão de criar, mesmo com `createRoute` definido. */
export const SemPermissao = {
  args: {
    title: 'Usuários',
    createRoute: 'home',
    createPermission: false,
  },
};
