import ELayoutPublic from './ELayoutPublic.vue';
import EInputText from '../form/EInputText.vue';
import EInputPassword from '../form/EInputPassword.vue';
import EButton from '../button/EButton.vue';

/**
 * @type { import('@storybook/vue3-vite').Meta<typeof ELayoutPublic> }
 */
export default {
  title: 'Components/Layout/ELayoutPublic',
  component: ELayoutPublic,
  tags: ['autodocs'],
};

/** Exemplo com um formulário de login típico, pra mostrar a centralização do conteúdo. */
export const Playground = {
  render: () => ({
    components: { ELayoutPublic, EInputText, EInputPassword, EButton },
    template: `
      <ELayoutPublic>
        <h1 style="margin-top: 0;">Entrar</h1>
        <div style="display: flex; flex-direction: column; gap: 16px;">
          <EInputText label="E-mail" />
          <EInputPassword label="Senha" />
          <EButton native-type="submit" label="Entrar" style="width: 100%;" />
        </div>
      </ELayoutPublic>
    `,
  }),
};
