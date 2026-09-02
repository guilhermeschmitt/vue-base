import { ref } from 'vue';
import EAutoComplete from './EAutoComplete.vue';

const countries = [
  { label: 'Australia', value: 'au' },
  { label: 'Austria', value: 'at' },
  { label: 'Brazil', value: 'br' },
  { label: 'Belgium', value: 'be' },
  { label: 'Canada', value: 'ca' },
  { label: 'Germany', value: 'de' },
  { label: 'Denmark', value: 'dk' },
];

/** Simula uma chamada de API: espera um pouco e filtra por substring no label. */
function fakeSearch(query) {
  return new Promise((resolve) => {
    setTimeout(() => {
      const needle = query.toLowerCase();
      resolve(countries.filter((c) => c.label.toLowerCase().includes(needle)));
    }, 800);
  });
}

/**
 * Todas as stories aqui fazem uma busca assíncrona de verdade (simulada,
 * ~800ms) — digite algo como "a" pra ver o debounce (300ms por padrão) e o
 * loading interno em ação. Não existe control de `options`/`loading` porque
 * ambos são geridos pelo próprio componente/pela story, não editáveis
 * manualmente.
 *
 * @type { import('@storybook/vue3-vite').Meta<typeof EAutoComplete> }
 */
export default {
  title: 'Components/Form/EAutoComplete',
  component: EAutoComplete,
  tags: ['autodocs'],
  argTypes: {
    id: { control: 'text' },
    label: { control: 'text' },
    placeholder: { control: 'text' },
    required: { control: 'boolean' },
    error: { control: 'text' },
    help: { control: 'text' },
    disabled: { control: 'boolean' },
    multiple: { control: 'boolean' },
    selectAll: { control: 'boolean' },
    selectAllLabel: { control: 'text' },
    showClear: { control: 'boolean' },
    loadingLabel: { control: 'text' },
    debounce: { control: 'number' },
    options: { control: false },
    modelValue: { control: false },
  },
  args: {
    id: 'pais',
    label: 'País',
    placeholder: 'Digite pra buscar...',
    required: false,
    error: '',
    help: '',
    disabled: false,
    multiple: false,
    selectAll: false,
    selectAllLabel: 'Selecionar todos',
    showClear: true,
    loadingLabel: 'Carregando...',
    debounce: 300,
  },
  render: (args) => ({
    components: { EAutoComplete },
    setup() {
      const options = ref([]);

      async function onSearch(query) {
        options.value = await fakeSearch(query);
      }

      return { args, options, onSearch };
    },
    template: `
      <EAutoComplete
        v-bind="args"
        :options="options"
        :model-value="args.modelValue"
        style="max-width: 320px;"
        @update:modelValue="args.modelValue = $event"
        @search="onSearch"
      />
    `,
  }),
};

export const Playground = {
  args: { modelValue: null },
};

export const Multiplo = {
  args: { multiple: true, modelValue: [] },
};

export const MultiploComSelecionarTodos = {
  args: { multiple: true, selectAll: true, modelValue: [] },
};

export const WithError = {
  args: { modelValue: null, error: 'Selecione um país.' },
};

export const Disabled = {
  args: { disabled: true, modelValue: null },
};
