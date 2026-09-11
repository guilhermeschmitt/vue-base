import { ref } from 'vue';
import * as yup from 'yup';
import EStepper from './EStepper.vue';
import EInputText from './EInputText.vue';
import ERow from '../layout/ERow.vue';
import ECol from '../layout/ECol.vue';
import { useValidation } from '../../composables/validation';

const STEPS = [
  { key: 'basic', label: 'Client data' },
  { key: 'plans', label: 'Plans' },
  { key: 'address', label: 'Address' },
];

const STEP_FIELDS = {
  basic: ['name', 'email'],
  plans: ['plan'],
  address: ['zipCode'],
};

const schema = yup.object({
  name: yup.string().required('Name is a required field'),
  email: yup.string().email().required('E-mail is a required field'),
  plan: yup.string().required('Plan is a required field'),
  zipCode: yup.string().required('Zip code is a required field'),
});

/**
 * Exemplo ponta a ponta: `EStepper` + `useValidation` de verdade (não é
 * mockado) — `before-next` chama `validate(STEP_FIELDS[step.key])`, então
 * "Next" só avança se os campos *daquele* passo estiverem válidos; os
 * outros passos (ainda não visitados) não são cobrados até chegar neles.
 *
 * @type { import('@storybook/vue3-vite').Meta<typeof EStepper> }
 */
export default {
  title: 'Components/Form/EStepper',
  component: EStepper,
  tags: ['autodocs'],
  argTypes: {
    linear: { control: 'boolean' },
    backButtonLabel: { control: 'text' },
    nextButtonLabel: { control: 'text' },
    finishButtonLabel: { control: 'text' },
    loading: { control: 'boolean' },
    state: { control: 'select', options: ['INSERT', 'EDIT', 'VIEW'] },
    steps: { control: false },
    beforeNext: { control: false },
    header: { control: false },
  },
  args: {
    linear: true,
    backButtonLabel: 'Voltar',
    nextButtonLabel: 'Próximo',
    finishButtonLabel: 'Concluir',
    loading: false,
    state: 'INSERT',
  },
  render: (args) => ({
    components: { EStepper, EInputText, ERow, ECol },
    setup() {
      const form = ref({ name: '', email: '', plan: '', zipCode: '' });
      const currentStep = ref('basic');
      const lastEvent = ref('');

      const { errors, validate } = useValidation({ schema, data: form });

      function beforeNext(step) {
        return validate(STEP_FIELDS[step.key]);
      }

      function onFinish() {
        lastEvent.value = `finish: ${JSON.stringify(form.value)}`;
      }

      function onCancel() {
        lastEvent.value = 'cancel';
      }

      return { args, STEPS, form, errors, currentStep, beforeNext, onFinish, onCancel, lastEvent };
    },
    template: `
      <div style="max-width: 560px;">
        <EStepper
          v-bind="args"
          :steps="STEPS"
          v-model="currentStep"
          :before-next="beforeNext"
          @finish="onFinish"
          @cancel="onCancel"
        >
          <template #basic>
            <ERow gap="4">
              <ECol :cols="8"><EInputText id="name" v-model="form.name" :error="errors?.name" label="Name" required /></ECol>
              <ECol :cols="8"><EInputText id="email" v-model="form.email" :error="errors?.email" label="E-mail" required /></ECol>
            </ERow>
          </template>
          <template #plans>
            <EInputText id="plan" v-model="form.plan" :error="errors?.plan" label="Plan" required />
          </template>
          <template #address>
            <EInputText id="zipCode" v-model="form.zipCode" :error="errors?.zipCode" label="Zip code" required />
          </template>
        </EStepper>
        <p v-if="lastEvent" style="margin-top: 12px; font-size: 13px; color: var(--e-color-text-secondary);">Último evento: {{ lastEvent }}</p>
      </div>
    `,
  }),
};

/** Clique em "Próximo" sem preencher os campos — bloqueia no passo atual e mostra o erro inline, igual um EForm normal. */
export const Playground = {};

/** `linear: false` libera clicar em qualquer passo do indicador a qualquer momento, sem precisar visitar em ordem. */
export const NaoLinear = {
  args: { linear: false },
};

/** Todos os campos desabilitados (via `useFormDisabled`, automático), navegação livre entre os passos (pra revisar), sem botão "Concluir" no último. */
export const Visualizando = {
  args: { state: 'VIEW' },
};

export const Carregando = {
  args: { loading: true },
};
