import ETooltip from './ETooltip.vue';
import EButton from '../button/EButton.vue';

/** @type { import('@storybook/vue3-vite').Meta<typeof ETooltip> } */
export default {
  title: 'Components/Overlay/ETooltip',
  component: ETooltip,
  tags: ['autodocs'],
  argTypes: {
    text: { control: 'text' },
    placement: { control: 'select', options: ['top', 'right', 'bottom', 'left'] },
    disabled: { control: 'boolean' },
  },
  args: {
    text: 'Texto do tooltip',
    placement: 'top',
    disabled: false,
  },
  render: (args) => ({
    components: { ETooltip, EButton },
    setup: () => ({ args }),
    template: `
      <div style="display: flex; justify-content: center; padding: 64px;">
        <ETooltip v-bind="args">
          <template #default="{ describedBy }">
            <EButton label="Passe o mouse" :aria-describedby="describedBy" />
          </template>
        </ETooltip>
      </div>
    `,
  }),
};

export const Playground = {};

/** As quatro posições possíveis, lado a lado. */
export const Posicoes = {
  render: () => ({
    components: { ETooltip, EButton },
    template: `
      <div style="display: flex; gap: 96px; justify-content: center; padding: 96px 32px;">
        <ETooltip text="Em cima" placement="top">
          <template #default="{ describedBy }"><EButton label="top" :aria-describedby="describedBy" /></template>
        </ETooltip>
        <ETooltip text="À direita" placement="right">
          <template #default="{ describedBy }"><EButton label="right" :aria-describedby="describedBy" /></template>
        </ETooltip>
        <ETooltip text="Embaixo" placement="bottom">
          <template #default="{ describedBy }"><EButton label="bottom" :aria-describedby="describedBy" /></template>
        </ETooltip>
        <ETooltip text="À esquerda" placement="left">
          <template #default="{ describedBy }"><EButton label="left" :aria-describedby="describedBy" /></template>
        </ETooltip>
      </div>
    `,
  }),
};
