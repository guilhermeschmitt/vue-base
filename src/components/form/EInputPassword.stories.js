import EInputPassword from './EInputPassword.vue';

/** @type { import('@storybook/vue3-vite').Meta<typeof EInputPassword> } */
export default {
  title: 'Components/Form/EInputPassword',
  component: EInputPassword,
  tags: ['autodocs'],
  argTypes: {
    id: { control: 'text' },
    label: { control: 'text' },
    required: { control: 'boolean' },
    error: { control: 'text' },
    help: { control: 'text' },
    disabled: { control: 'boolean' },
    showToggle: { control: 'boolean' },
    modelValue: { control: 'text' },
    show: { control: 'boolean' },
  },
  args: {
    id: 'password',
    label: 'Senha',
    required: false,
    error: '',
    help: '',
    disabled: false,
    showToggle: true,
    modelValue: '',
    show: false,
  },
  render: (args) => ({
    components: { EInputPassword },
    setup: () => ({ args }),
    template: `
      <EInputPassword
        v-bind="args"
        style="max-width: 320px;"
        @update:modelValue="args.modelValue = $event"
        @update:show="args.show = $event"
      />
    `,
  }),
};

export const Playground = {};

/** Slot `#extra` com uma lista simples de requisitos (a lógica de força/validação é responsabilidade de quem usa, o componente só cede o espaço). */
export const WithRequirementsSlot = {
  render: (args) => ({
    components: { EInputPassword },
    setup: () => ({ args }),
    template: `
      <EInputPassword
        v-bind="args"
        style="max-width: 320px;"
        @update:modelValue="args.modelValue = $event"
        @update:show="args.show = $event"
      >
        <template #extra>
          <ul style="list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 4px; font-size: 13px; color: var(--e-color-text-secondary);">
            <li>✓ At least 12 characters</li>
            <li>✓ Contains uppercase letter</li>
            <li>✓ Contains lowercase letter</li>
            <li>✓ Contains number</li>
            <li>✓ Contains special character</li>
          </ul>
        </template>
      </EInputPassword>
    `,
  }),
};

export const WithoutToggle = {
  args: { showToggle: false },
};

export const WithError = {
  args: { error: 'A senha precisa ter pelo menos 12 caracteres.' },
};

export const Disabled = {
  args: { disabled: true },
};
