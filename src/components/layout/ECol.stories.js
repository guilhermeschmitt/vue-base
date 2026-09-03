import ERow from './ERow.vue';
import ECol from './ECol.vue';

function swatch(text) {
  return `<div style="background: var(--e-color-primary-subtle); border: 1px solid var(--e-color-primary-border); border-radius: var(--e-radius-md); padding: 12px; text-align: center;">${text}</div>`;
}

/**
 * ECol só faz sentido dentro de um `ERow` (ver `ERow.stories.js` para mais
 * exemplos, inclusive `cols` responsivo).
 * @type { import('@storybook/vue3-vite').Meta<typeof ECol> }
 */
export default {
  title: 'Components/Layout/ECol',
  component: ECol,
  tags: ['autodocs'],
  argTypes: {
    cols: { control: 'number' },
  },
  args: {
    cols: 8,
  },
};

export const Playground = {
  render: (args) => ({
    components: { ERow, ECol },
    setup: () => ({ args }),
    template: `
      <ERow>
        <ECol v-bind="args">${swatch('ECol')}</ECol>
      </ERow>
    `,
  }),
};
