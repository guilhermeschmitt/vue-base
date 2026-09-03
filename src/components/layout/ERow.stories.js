import ERow from './ERow.vue';
import ECol from './ECol.vue';

function swatch(text) {
  return `<div style="background: var(--e-color-primary-subtle); border: 1px solid var(--e-color-primary-border); border-radius: var(--e-radius-md); padding: 12px; text-align: center;">${text}</div>`;
}

/** @type { import('@storybook/vue3-vite').Meta<typeof ERow> } */
export default {
  title: 'Components/Layout/ERow',
  component: ERow,
  tags: ['autodocs'],
  argTypes: {
    gap: { control: 'select', options: [0, 1, 2, 3, 4, 5, 6, 8, 10, 12, 16] },
  },
  args: {
    gap: 4,
  },
};

/** Grid de 16 colunas — cada `ECol` abaixo ocupa um span fixo (mesmo em qualquer largura de tela). */
export const Playground = {
  render: (args) => ({
    components: { ERow, ECol },
    setup: () => ({ args }),
    template: `
      <ERow v-bind="args">
        <ECol :cols="4">${swatch('cols: 4')}</ECol>
        <ECol :cols="4">${swatch('cols: 4')}</ECol>
        <ECol :cols="4">${swatch('cols: 4')}</ECol>
        <ECol :cols="4">${swatch('cols: 4')}</ECol>
        <ECol :cols="8">${swatch('cols: 8')}</ECol>
        <ECol :cols="8">${swatch('cols: 8')}</ECol>
        <ECol :cols="16">${swatch('cols: 16')}</ECol>
      </ERow>
    `,
  }),
};

/**
 * `cols` como objeto varia o span por breakpoint (mobile-first — redimensione
 * a janela do preview para ver o efeito). Breakpoints: `sm`/`md`/`lg`/`xl`/`xxl`,
 * iguais ao Bootstrap 5.
 */
export const Responsive = {
  render: (args) => ({
    components: { ERow, ECol },
    setup: () => ({ args }),
    template: `
      <ERow v-bind="args">
        <ECol :cols="{ base: 16, sm: 8, lg: 4 }">${swatch('base: 16, sm: 8, lg: 4')}</ECol>
        <ECol :cols="{ base: 16, sm: 8, lg: 4 }">${swatch('base: 16, sm: 8, lg: 4')}</ECol>
        <ECol :cols="{ base: 16, sm: 8, lg: 4 }">${swatch('base: 16, sm: 8, lg: 4')}</ECol>
        <ECol :cols="{ base: 16, sm: 8, lg: 4 }">${swatch('base: 16, sm: 8, lg: 4')}</ECol>
      </ERow>
    `,
  }),
};

/** `gap` mapeia direto para a escala de espaçamento (`--e-space-N`). */
export const Gap = {
  render: (args) => ({
    components: { ERow, ECol },
    setup: () => ({ args }),
    template: `
      <ERow gap="0">
        <ECol :cols="4">${swatch('gap: 0')}</ECol>
        <ECol :cols="4">${swatch('gap: 0')}</ECol>
        <ECol :cols="4">${swatch('gap: 0')}</ECol>
        <ECol :cols="4">${swatch('gap: 0')}</ECol>
      </ERow>
      <br />
      <ERow gap="8">
        <ECol :cols="4">${swatch('gap: 8')}</ECol>
        <ECol :cols="4">${swatch('gap: 8')}</ECol>
        <ECol :cols="4">${swatch('gap: 8')}</ECol>
        <ECol :cols="4">${swatch('gap: 8')}</ECol>
      </ERow>
    `,
  }),
};
