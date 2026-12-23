import { ref } from 'vue';
import EAddress from './EAddress.vue';
import EModalContainer from '../overlay/EModalContainer.vue';
import EToast from '../overlay/EToast.vue';
import { scopeErrors } from '../../composables/validation';

/**
 * Digite um CEP válido (ex.: `01001-000`, Praça da Sé/SP) e saia do campo —
 * o resto dos campos é preenchido sozinho pela API pública do ViaCEP
 * (precisa de internet de verdade, não é mockado aqui). `EModalContainer`/
 * `EToast` estão montados junto só porque `useToast()` (erro de CEP não
 * encontrado) precisa de um lugar pra renderizar.
 * @type { import('@storybook/vue3-vite').Meta<typeof EAddress> }
 */
export default {
  title: 'Components/Form/EAddress',
  component: EAddress,
  tags: ['autodocs'],
  argTypes: {
    disabled: { control: 'boolean' },
    lockAutoFilledFields: { control: 'boolean' },
  },
  args: {
    disabled: false,
    lockAutoFilledFields: true,
  },
};

export const Playground = {
  render: (args) => ({
    components: { EAddress, EModalContainer, EToast },
    setup() {
      const address = ref({
        zipCode: '',
        street: '',
        number: '',
        complement: '',
        neighborhood: '',
        city: '',
        stateCode: '',
        state: '',
        mainAddress: false,
      });

      return { args, address };
    },
    template: `
      <div>
        <EAddress v-bind="args" v-model="address" />
        <EModalContainer />
        <EToast />
      </div>
    `,
  }),
};

/** `city`/`state`/`stateCode` liberados pra edição manual (sem depender só do ViaCEP). */
export const CamposDeEnderecoEditaveis = {
  args: {
    lockAutoFilledFields: false,
  },
  render: Playground.render,
};

/**
 * Simula o formato real de erro que `useValidation`/`useForm` devolvem pra
 * um `yup.object()` aninhado (chave com ponto, `"address.zipCode"`, não
 * `errors.address.zipCode`) — e usa `scopeErrors` (exportada pela lib) pra
 * recortar isso no formato que o `EAddress` espera. Ver o aviso no JSDoc do
 * componente.
 */
export const ComErros = {
  render: (args) => ({
    components: { EAddress, EModalContainer, EToast },
    setup() {
      const address = ref({
        zipCode: '',
        street: '',
        number: '',
        complement: '',
        neighborhood: '',
        city: '',
        stateCode: '',
        state: '',
        mainAddress: false,
      });
      const errors = {
        'address.zipCode': 'CEP obrigatório.',
        'address.number': 'Número obrigatório.',
      };
      return { args, address, addressErrors: scopeErrors(errors, 'address') };
    },
    template: `<EAddress v-bind="args" v-model="address" :errors="addressErrors" />`,
  }),
};

export const Disabled = {
  args: { disabled: true },
  render: (args) => ({
    components: { EAddress },
    setup() {
      const address = ref({
        zipCode: '01001-000',
        street: 'Praça da Sé',
        number: '1',
        complement: 'lado ímpar',
        neighborhood: 'Sé',
        city: 'São Paulo',
        stateCode: 'SP',
        state: 'São Paulo',
        mainAddress: true,
      });
      return { args, address };
    },
    template: `<EAddress v-bind="args" v-model="address" />`,
  }),
};
