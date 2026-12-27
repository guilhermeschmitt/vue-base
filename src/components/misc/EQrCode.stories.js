import EQrCode from './EQrCode.vue';

/** @type { import('@storybook/vue3-vite').Meta<typeof EQrCode> } */
export default {
  title: 'Components/Misc/EQrCode',
  component: EQrCode,
  tags: ['autodocs'],
  argTypes: {
    text: { control: 'text' },
    label: { control: 'text' },
  },
  args: {
    text: 'https://example.com/ticket/3f0c2a9e-1b4d-4c7e-9a51-2f8d6c1e7b90',
    label: 'QR code',
  },
};

export const Playground = {};
