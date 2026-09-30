import { ref } from 'vue';
import ETabs from './ETabs.vue';

const TABS = [
  { key: 'comments', label: 'Comentários', icon: 'chat', count: 3 },
  { key: 'attachments', label: 'Anexos', icon: 'attach_file' },
  { key: 'history', label: 'Histórico', icon: 'history' },
  { key: 'errors', label: 'Erros', icon: 'report', disabled: true },
];

/** @type { import('@storybook/vue3-vite').Meta<typeof ETabs> } */
export default {
  title: 'Components/Panel/ETabs',
  component: ETabs,
  tags: ['autodocs'],
  argTypes: {
    tabs: { control: 'object' },
    label: { control: 'text' },
  },
  args: {
    tabs: TABS,
    label: 'Detalhes da tarefa',
  },
  render: (args) => ({
    components: { ETabs },
    setup: () => ({ args, tab: ref('comments') }),
    template: `
      <ETabs v-bind="args" v-model="tab">
        <template #comments><p>3 comentários.</p></template>
        <template #attachments><p>Nenhum anexo.</p></template>
        <template #history><p>Histórico da tarefa.</p></template>
        <template #errors><p>Erros apontados.</p></template>
      </ETabs>
      <p style="margin-top: 16px; font-size: 12px;">v-model: {{ tab }}</p>
    `,
  }),
};

export const Playground = {};

/** Sem ícones nem contadores. Setas ←/→, Home e End trocam de aba pelo teclado. */
export const Simples = {
  args: { tabs: TABS.map(({ key, label }) => ({ key, label })) },
};

/** Contador como texto ("2/5") e com tom de atenção (`countTone`). */
export const ContadorComTom = {
  args: {
    tabs: [
      { key: 'comments', label: 'Comentários', icon: 'chat', count: 3 },
      { key: 'attachments', label: 'Checklist', icon: 'checklist', count: '2/5', countTone: 'warning' },
      { key: 'history', label: 'Histórico', icon: 'history' },
      { key: 'errors', label: 'Erros', icon: 'report', count: 1, countTone: 'danger' },
    ],
  },
};

/** Muitas abas numa largura pequena: a lista rola na horizontal. */
export const Estreito = {
  render: (args) => ({
    components: { ETabs },
    setup: () => ({ args, tab: ref(null) }),
    template: `<div style="max-width: 280px;"><ETabs v-bind="args" v-model="tab"><template #comments>...</template></ETabs></div>`,
  }),
};
