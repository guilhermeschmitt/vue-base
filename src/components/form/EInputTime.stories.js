import EInputTime from './EInputTime.vue';

/** @type { import('@storybook/vue3-vite').Meta<typeof EInputTime> } */
export default {
  title: 'Components/Form/EInputTime',
  component: EInputTime,
  tags: ['autodocs'],
  argTypes: {
    id: { control: 'text' },
    label: { control: 'text' },
    required: { control: 'boolean' },
    error: { control: 'text' },
    help: { control: 'text' },
    disabled: { control: 'boolean' },
    step: { control: 'number' },
    modelValue: { control: 'text' },
  },
  args: {
    id: 'starts-at',
    label: 'Starts at',
    required: false,
    error: '',
    help: '',
    disabled: false,
    step: 5,
    modelValue: '09:00',
  },
  render: (args) => ({
    components: { EInputTime },
    setup: () => ({ args }),
    template: `<EInputTime v-bind="args" style="max-width: 200px;" @update:modelValue="args.modelValue = $event" />`,
  }),
};

export const Playground = {};

export const WithError = {
  args: { required: true, error: 'Choose an end time after the start.' },
};
