import EFloating from './EFloating.vue';
import EButton from '../button/EButton.vue';
import EIcon from '../icon/EIcon.vue';

/** @type { import('@storybook/vue3-vite').Meta<typeof EFloating> } */
export default {
  title: 'Components/Overlay/EFloating',
  component: EFloating,
  tags: ['autodocs'],
  argTypes: {
    anchor: { control: 'select', options: ['bottom-right', 'bottom-left', 'top-right', 'top-left'] },
    offset: { control: 'number' },
    storageKey: { control: 'text' },
    label: { control: 'text' },
    step: { control: 'number' },
  },
  args: {
    anchor: 'bottom-right',
    offset: 20,
    storageKey: '',
    label: 'Move panel',
    step: 16,
  },
  parameters: { layout: 'fullscreen' },
  render: (args) => ({
    components: { EFloating, EButton, EIcon },
    setup: () => ({ args }),
    template: `
      <div style="min-height: 420px; padding: 24px; color: var(--e-color-text-secondary);">
        Arraste o painel pela alça (ou pelo fundo dele), ou foque a alça e use as setas. Home volta pro canto.
        <EFloating v-bind="args">
          <template #default="{ handle }">
            <div style="display: flex; align-items: center; gap: 8px; padding: 8px 12px; background: var(--e-color-surface); border: 1px solid var(--e-color-border); border-radius: var(--e-radius-lg); box-shadow: var(--e-shadow-md);">
              <span v-bind="handle" style="display: inline-flex;"><EIcon icon="drag_indicator" /></span>
              <span>Painel flutuante</span>
              <EButton icon="close" ghost rounded size="small" label="Fechar" />
            </div>
          </template>
        </EFloating>
      </div>
    `,
  }),
};

export const Playground = {};

/** Posição lembrada no `localStorage` (recarregue a story depois de mover). */
export const LembrarPosicao = {
  args: { storageKey: 'storybook.e-floating', anchor: 'top-left' },
};
