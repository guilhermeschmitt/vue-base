import { ref } from 'vue';
import EForm from './EForm.vue';
import EInputText from './EInputText.vue';
import ESelect from './ESelect.vue';

const categorias = [
  { label: 'Clientes', value: 'clientes' },
  { label: 'Fornecedores', value: 'fornecedores' },
];

/**
 * Exemplo ponta a ponta: EForm + campos reais (EInputText, ESelect). Numa
 * app de verdade, `form`/`loading`/`state` viriam do `useForm()`
 * (src/composables/form.js) em vez de refs locais como aqui.
 *
 * @type { import('@storybook/vue3-vite').Meta<typeof EForm> }
 */
export default {
  title: 'Components/Form/EForm',
  component: EForm,
  tags: ['autodocs'],
  argTypes: {
    formTitle: { control: 'text' },
    hideTitle: { control: 'boolean' },
    hideFotter: { control: 'boolean' },
    saveButtonLabel: { control: 'text' },
    loading: { control: 'boolean' },
    state: { control: 'select', options: ['INSERT', 'EDIT', 'VIEW'] },
    transparent: { control: 'boolean' },
    header: { control: false },
  },
  args: {
    formTitle: 'Dados do usuário',
    hideTitle: false,
    hideFotter: false,
    saveButtonLabel: 'Salvar',
    loading: false,
    state: 'INSERT',
    transparent: false,
  },
  render: (args) => ({
    components: { EForm, EInputText, ESelect },
    setup() {
      const form = ref({ nome: '', categoria: null });
      const lastEvent = ref('');

      function onSubmit() {
        lastEvent.value = `submit: ${JSON.stringify(form.value)}`;
      }

      function onCancel() {
        lastEvent.value = 'cancel';
      }

      return { args, form, categorias, lastEvent, onSubmit, onCancel };
    },
    template: `
      <div style="max-width: 480px;">
        <EForm v-bind="args" @submit="onSubmit" @cancel="onCancel">
          <EInputText id="nome" label="Nome" required v-model="form.nome" />
          <ESelect id="categoria" label="Categoria" :options="categorias" v-model="form.categoria" />
        </EForm>
        <p v-if="lastEvent" style="margin-top: 12px; font-size: 13px; color: var(--e-color-text-secondary);">Último evento: {{ lastEvent }}</p>
      </div>
    `,
  }),
};

/** Digite algo e aperte Enter dentro de um campo — o formulário é submetido nativamente, sem precisar clicar no botão. Foco já começa no primeiro campo. */
export const Playground = {};

export const Editando = {
  args: { state: 'EDIT', formTitle: 'Editar usuário' },
};

/** VIEW esconde o botão de confirmar e troca "Cancelar" por "Sair". */
export const Visualizando = {
  args: { state: 'VIEW', formTitle: 'Visualizar usuário' },
};

/** O ECard some inteiro (campos + rodapé) e mostra um spinner enquanto `loading` é `true`. */
export const Carregando = {
  args: { loading: true },
};

export const ComHeader = {
  render: (args) => ({
    components: { EForm, EInputText },
    setup() {
      const form = ref({ nome: '' });
      return {
        args,
        form,
        header: {
          section: 'Administração',
          title: 'Novo usuário',
          withBackLink: true,
        },
      };
    },
    template: `
      <EForm v-bind="args" :header="header" style="max-width: 480px;">
        <EInputText id="nome" label="Nome" v-model="form.nome" />
      </EForm>
    `,
  }),
};

export const RodapeCustomizado = {
  name: 'Rodapé customizado (#footer)',
  render: (args) => ({
    components: { EForm, EInputText },
    setup() {
      const form = ref({ nome: '' });
      return { args, form };
    },
    template: `
      <EForm v-bind="args" style="max-width: 480px;">
        <EInputText id="nome" label="Nome" v-model="form.nome" />
        <template #footer>
          <div style="display: flex; justify-content: space-between;">
            <span style="font-size: 13px; color: var(--e-color-text-secondary);">Rodapé livre, via slot #footer</span>
          </div>
        </template>
      </EForm>
    `,
  }),
};
