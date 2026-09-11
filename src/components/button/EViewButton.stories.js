import EViewButton from './EViewButton.vue';
// import { usePermission } from '../../composables/permission';

/** @type { import('@storybook/vue3-vite').Meta<typeof EViewButton> } */
export default {
  title: 'Components/Button/EViewButton',
  component: EViewButton,
  tags: ['autodocs'],
  argTypes: {
    permission: { control: 'boolean' },
    disabled: { control: 'boolean' },
    disabledReason: { control: 'text' },
  },
  args: {
    permission: true,
    disabled: false,
    params: { id: 1 },
  },
};

export const Playground = {};

// TEMPORARIAMENTE DESLIGADO: a checagem de `permission` está comentada no
// componente (ainda não existe back-end de autenticação/permissões), então
// essas duas histórias não refletem mais o comportamento real — reative
// junto com a checagem em EViewButton.vue.
//
// /** Sem permissão — fica desabilitado, mas continua visível. */
// export const SemPermissao = {
//   args: {
//     permission: false,
//   },
// };
//
// /**
//  * `permission` também aceita uma chave (string/array), checada via
//  * `usePermission().hasPermission(...)` contra o que foi passado em
//  * `Core.init(app, router, { permissions })`. Aqui, `READ_USER` está entre as
//  * permissões concedidas (fica habilitado) e `DELETE_USER` não (fica
//  * desabilitado) — troque o valor do controle `permission` acima pra ver.
//  */
// export const PermissaoPorChave = {
//   render: () => ({
//     components: { EViewButton },
//     setup() {
//       usePermission().setPermissions({ permissions: ['READ_USER'] });
//       return {};
//     },
//     template: `
//       <div style="display: flex; gap: 12px;">
//         <EViewButton :params="{ id: 1 }" permission="READ_USER" />
//         <EViewButton :params="{ id: 1 }" permission="DELETE_USER" />
//       </div>
//     `,
//   }),
// };
