import EInputText from './EInputText.vue';

/** @type { import('@storybook/vue3-vite').Meta<typeof EInputText> } */
export default {
  title: 'Components/Form/EInputText',
  component: EInputText,
  tags: ['autodocs'],
  argTypes: {
    id: { control: 'text' },
    label: { control: 'text' },
    required: { control: 'boolean' },
    error: { control: 'text' },
    help: { control: 'text' },
    disabled: { control: 'boolean' },
    loading: { control: 'boolean' },
    modelValue: { control: 'text' },
  },
  args: {
    id: 'username',
    label: 'Username',
    required: false,
    error: '',
    help: '',
    disabled: false,
    loading: false,
    modelValue: '',
  },
  render: (args) => ({
    components: { EInputText },
    setup: () => ({ args }),
    template: `<EInputText v-bind="args" style="max-width: 320px;" @update:modelValue="args.modelValue = $event" />`,
  }),
};

export const Playground = {};

export const Required = {
  args: { required: true },
};

export const WithHelp = {
  args: { help: 'Enter your username to reset your password.' },
};

export const WithError = {
  args: { error: 'This username is already taken.' },
};

export const Disabled = {
  args: { disabled: true, modelValue: 'Enter text' },
};

export const Loading = {
  args: { loading: true, modelValue: 'Enter text' },
};
