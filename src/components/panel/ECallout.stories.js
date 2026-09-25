import ECallout from './ECallout.vue';

/** @type { import('@storybook/vue3-vite').Meta<typeof ECallout> } */
export default {
  title: 'Components/Panel/ECallout',
  component: ECallout,
  tags: ['autodocs'],
  argTypes: {
    type: { control: 'select', options: ['primary', 'info', 'success', 'warning', 'danger'] },
    title: { control: 'text' },
    icon: { control: 'text' },
  },
  args: {
    type: 'primary',
    title: 'Como funciona',
  },
  render: (args) => ({
    components: { ECallout },
    setup: () => ({ args }),
    template: `
      <ECallout v-bind="args">
        <ul>
          <li><strong>TE (tempo estimado):</strong> quanto o step leva pra uma unidade.</li>
          <li><strong>TA (tempo adicional):</strong> tempo a mais pra cada unidade extra.</li>
        </ul>
      </ECallout>
    `,
  }),
};

export const Playground = {};

/** Um de cada `type`, com o ícone padrão de cada um. */
export const Tipos = {
  render: () => ({
    components: { ECallout },
    template: `
      <div style="display: flex; flex-direction: column; gap: 12px;">
        <ECallout type="primary" title="Primary">Explicação de como a tela funciona.</ECallout>
        <ECallout type="info" title="Info">Informação complementar.</ECallout>
        <ECallout type="success" title="Success">Tudo certo por aqui.</ECallout>
        <ECallout type="warning" title="Warning">Confira antes de continuar.</ECallout>
        <ECallout type="danger" title="Danger">Algo impede de continuar.</ECallout>
      </div>
    `,
  }),
};

/** Sem título, o ícone fica ao lado do texto — bom pra um erro da tela inteira (com `role="alert"`). */
export const SemTitulo = {
  render: () => ({
    components: { ECallout },
    template: `
      <ECallout type="danger" role="alert">
        Preencha o tempo estimado das <strong>3</strong> células destacadas antes de continuar.
      </ECallout>
    `,
  }),
};
