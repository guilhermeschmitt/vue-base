import EStatCard from './EStatCard.vue';

/** @type { import('@storybook/vue3-vite').Meta<typeof EStatCard> } */
export default {
  title: 'Components/Panel/EStatCard',
  component: EStatCard,
  tags: ['autodocs'],
  argTypes: {
    label: { control: 'text' },
    value: { control: 'text' },
    icon: { control: 'text' },
    type: { control: 'select', options: ['neutral', 'primary', 'success', 'warning', 'danger', 'info'] },
    description: { control: 'text' },
    loading: { control: 'boolean' },
  },
  args: {
    label: 'Em andamento',
    value: 3,
    icon: 'play_circle',
    type: 'primary',
    description: '',
    loading: false,
  },
  render: (args) => ({
    components: { EStatCard },
    setup: () => ({ args }),
    template: `<div style="max-width: 280px;"><EStatCard v-bind="args" /></div>`,
  }),
};

export const Playground = {};

/** `description` é a linha de apoio — bom pra deixar explícito o período/regra que o número segue. */
export const ComDescricao = {
  args: { label: 'Em risco', value: 5, icon: 'warning', type: 'danger', description: '7+ dias sem treinar' },
};

/** Sem `icon`, a pastilha some e o texto ocupa a largura toda. */
export const SemIcone = {
  args: { icon: '', label: 'Alunos ativos', value: 42 },
};

/** `value` nulo mostra um traço em vez de um espaço vazio. */
export const SemValor = {
  args: { value: null },
};

export const Carregando = {
  args: { loading: true, description: 'linha de apoio' },
};

export const Tipos = {
  render: () => ({
    components: { EStatCard },
    template: `
      <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 16px;">
        <EStatCard label="Neutral" :value="1" icon="circle" />
        <EStatCard label="Primary" :value="2" icon="play_circle" type="primary" />
        <EStatCard label="Success" :value="3" icon="check_circle" type="success" />
        <EStatCard label="Warning" :value="4" icon="schedule" type="warning" />
        <EStatCard label="Danger" :value="5" icon="warning" type="danger" />
        <EStatCard label="Info" :value="6" icon="info" type="info" />
      </div>
    `,
  }),
};

/** `delta` compara com um período anterior: seta + sinal sempre; a cor diz se foi bom pela direção de `deltaGood`. */
export const ComVariacao = {
  args: {
    label: 'Median wait',
    value: '8m',
    icon: 'hourglass_top',
    delta: 12.5,
    deltaGood: 'down',
    deltaLabel: 'vs. previous 7 days',
  },
};

/** Variação de uma taxa em pontos percentuais. */
export const VariacaoEmPontos = {
  args: {
    label: 'Within wait target',
    value: '71%',
    icon: 'timer',
    delta: 3.2,
    deltaSuffix: ' pp',
    deltaLabel: 'vs. previous 7 days',
  },
};
