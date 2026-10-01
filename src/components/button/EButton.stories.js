import EButton from './EButton.vue';

/** @type { import('@storybook/vue3-vite').Meta<typeof EButton> } */
export default {
  title: 'Components/EButton',
  component: EButton,
  tags: ['autodocs'],
  argTypes: {
    type: {
      control: 'select',
      options: ['primary', 'secondary', 'success', 'danger'],
    },
    size: {
      control: 'select',
      options: ['small', 'medium', 'large'],
    },
    label: { control: 'text' },
    icon: { control: 'text' },
    prependIcon: { control: 'text' },
    suffixIcon: { control: 'text' },
    loading: { control: 'boolean' },
    loadingLabel: { control: 'text' },
    raised: { control: 'boolean' },
    rounded: { control: 'boolean' },
    ghost: { control: 'boolean' },
    outlined: { control: 'boolean' },
    disabled: { control: 'boolean' },
    onClick: { action: 'click' },
  },
  args: {
    type: 'primary',
    label: 'Botão',
    size: 'medium',
    loading: false,
    loadingLabel: 'Loading',
    raised: false,
    rounded: false,
    ghost: false,
    outlined: false,
    disabled: false,
  },
};

/**
 * Playground — mexa nos controles abaixo para ver cada propriedade do
 * EButton em ação isoladamente.
 */
export const Playground = {};

/** Os quatro estilos semânticos disponíveis via `type`. */
export const Types = {
  render: (args) => ({
    components: { EButton },
    setup: () => ({ args }),
    template: `
      <div style="display: flex; gap: 12px;">
        <EButton v-bind="args" type="primary" label="Primary" />
        <EButton v-bind="args" type="secondary" label="Secondary" />
        <EButton v-bind="args" type="success" label="Success" />
        <EButton v-bind="args" type="danger" label="Danger" />
      </div>
    `,
  }),
};

/** Os três tamanhos disponíveis via `size`. */
export const Sizes = {
  render: (args) => ({
    components: { EButton },
    setup: () => ({ args }),
    template: `
      <div style="display: flex; align-items: center; gap: 12px;">
        <EButton v-bind="args" size="small" label="Small" />
        <EButton v-bind="args" size="medium" label="Medium" />
        <EButton v-bind="args" size="large" label="Large" />
      </div>
    `,
  }),
};

/** `outlined`, `ghost`, `raised` e `rounded` — podem ser combinados entre si. */
export const Variants = {
  render: (args) => ({
    components: { EButton },
    setup: () => ({ args }),
    template: `
      <div style="display: flex; flex-wrap: wrap; gap: 12px;">
        <EButton v-bind="args" label="Solid" />
        <EButton v-bind="args" label="Outlined" outlined />
        <EButton v-bind="args" label="Ghost" ghost />
        <EButton v-bind="args" label="Raised" raised />
        <EButton v-bind="args" label="Rounded" rounded />
      </div>
    `,
  }),
};

/**
 * `prepend-icon` e `suffix-icon` flanqueiam o `label`; `icon` sozinho vira
 * um botão somente ícone (o `label`, se passado, vira o `aria-label`).
 */
export const WithIcons = {
  render: (args) => ({
    components: { EButton },
    setup: () => ({ args }),
    template: `
      <div style="display: flex; align-items: center; gap: 12px;">
        <EButton v-bind="args" label="Prepend" prepend-icon="add" />
        <EButton v-bind="args" label="Suffix" suffix-icon="arrow_forward" />
        <EButton v-bind="args" label="Ambos" prepend-icon="save" suffix-icon="check" />
        <EButton v-bind="args" icon="favorite" label="Favoritar" rounded />
      </div>
    `,
  }),
};

/** Enquanto `loading` é `true`, ícones e `label` são trocados por um spinner + `loading-label`. */
export const Loading = {
  args: {
    label: 'Salvar',
    loading: true,
    loadingLabel: 'Salvando...',
  },
};

/** `disabled` bloqueia o clique e aplica o estilo de desabilitado. */
export const Disabled = {
  args: {
    label: 'Indisponível',
    disabled: true,
  },
};

/** O slot `#content` substitui a composição padrão de ícone/label. */
export const CustomContent = {
  render: (args) => ({
    components: { EButton },
    setup: () => ({ args }),
    template: `
      <EButton v-bind="args">
        <template #content>
          <strong>Conteúdo 100% customizado</strong>
        </template>
      </EButton>
    `,
  }),
};

// `tooltip`: explica o que um botão somente ícone faz (hover/foco).
export const WithTooltip = {
  render: () => ({
    components: { EButton },
    template: `
      <div style="display: flex; gap: 8px; padding: 48px">
        <EButton icon="person_add" label="Add users" tooltip="Add users" ghost rounded />
        <EButton icon="person_remove" label="Remove users" tooltip="Remove users" tooltip-placement="bottom" ghost rounded />
        <EButton label="Disabled" tooltip="Explains why it is disabled" disabled />
      </div>
    `,
  }),
};

/**
 * `to` — navega pelo router e vira um `<a>` (RouterLink) com o visual do botão: Ctrl+clique abre em nova aba e o
 * leitor de tela anuncia "link". Desabilitado volta a ser `<button disabled>`.
 */
export const AsLink = {
  render: () => ({
    components: { EButton },
    template: `
      <div style="display: flex; gap: 8px; padding: 24px">
        <EButton label="Open" suffix-icon="arrow_forward" to="/" />
        <EButton label="Outlined link" outlined to="/" />
        <EButton label="Disabled link" to="/" disabled />
      </div>
    `,
  }),
};
