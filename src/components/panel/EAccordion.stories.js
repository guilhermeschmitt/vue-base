import { ref } from 'vue';
import EAccordion from './EAccordion.vue';
import EAccordionItem from './EAccordionItem.vue';
import ECheckbox from '../form/ECheckbox.vue';
import EInputNumber from '../form/EInputNumber.vue';

/** @type { import('@storybook/vue3-vite').Meta<typeof EAccordion> } */
export default {
  title: 'Components/Panel/EAccordion',
  component: EAccordion,
  tags: ['autodocs'],
  argTypes: {
    type: { control: 'select', options: ['single', 'multiple'] },
    collapsible: { control: 'boolean' },
  },
  args: {
    type: 'single',
    collapsible: true,
  },
  render: (args) => ({
    components: { EAccordion, EAccordionItem },
    setup: () => ({ args, open: ref(args.type === 'multiple' ? ['envio'] : 'envio') }),
    template: `
      <EAccordion v-bind="args" v-model="open" style="max-width: 480px;">
        <EAccordionItem value="envio" title="Como funciona o envio?">Enviamos em até 3 dias úteis.</EAccordionItem>
        <EAccordionItem value="troca" title="Posso trocar o produto?">Sim, em até 30 dias após o recebimento.</EAccordionItem>
        <EAccordionItem value="pagamento" title="Formas de pagamento" disabled>Indisponível.</EAccordionItem>
      </EAccordion>
    `,
  }),
};

export const Playground = {};

/** `type="multiple"`: o `v-model` é um array e cada item abre/fecha sozinho. */
export const Multiplo = {
  args: { type: 'multiple' },
};

/** Sem `collapsible`, sempre sobra um item aberto (só em `type="single"`). */
export const SemCollapsible = {
  args: { collapsible: false },
};

/**
 * Checkbox no cabeçalho via `#prepend` (fica ao lado do botão, não dentro dele — clicar nele não abre/fecha
 * o item), `description` como texto secundário e campos no conteúdo.
 */
export const ComControleNoCabecalho = {
  render: () => ({
    components: { EAccordion, EAccordionItem, ECheckbox, EInputNumber },
    setup: () => ({ open: ref(['squat']), done: ref(false), reps: ref(8) }),
    template: `
      <EAccordion v-model="open" type="multiple" style="max-width: 480px;">
        <EAccordionItem value="squat" title="Agachamento" description="Planejado: 4 × 8">
          <template #prepend><ECheckbox v-model="done" aria-label="Agachamento feito" /></template>
          <EInputNumber v-model="reps" label="Reps" />
        </EAccordionItem>
        <EAccordionItem value="press" title="Leg Press" description="Planejado: 4 × 10">
          <template #prepend><ECheckbox aria-label="Leg Press feito" /></template>
          <EInputNumber label="Reps" />
        </EAccordionItem>
      </EAccordion>
    `,
  }),
};
