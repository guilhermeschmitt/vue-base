import EAttachments from './EAttachments.vue';

// `source` em memória: o mesmo contrato que a tela monta em cima da API.
function memorySource(initial = []) {
  let attachments = [...initial];
  let nextId = 100;
  const data = () => ({
    maxSize: 20 * 1024 * 1024,
    contentTypes: [
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'image/jpeg',
      'image/png',
    ],
    canRestrict: true,
    attachments,
  });
  return {
    list: async () => data(),
    upload: async (file, { restricted, onProgress }) => {
      for (const value of [25, 50, 75, 100]) {
        onProgress?.(value);
        await new Promise((resolve) => setTimeout(resolve, 150));
      }
      attachments = [
        {
          id: nextId++,
          fileName: file.name,
          contentType: file.type || 'application/pdf',
          size: file.size,
          uploadedByName: 'You',
          uploadedAt: new Date().toISOString(),
          canDelete: true,
          restricted,
        },
        ...attachments,
      ];
      return data();
    },
    download: async (item) => new Blob([`Demo content of ${item.fileName}`], { type: 'text/plain' }),
    remove: async (item) => {
      attachments = attachments.filter((attachment) => attachment.id !== item.id);
      return data();
    },
  };
}

const FILES = [
  {
    id: 1,
    fileName: 'Sprint review agenda.docx',
    contentType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    size: 48_213,
    uploadedByName: 'Bruna Rocha',
    uploadedAt: '2026-10-13T09:12:00',
    canDelete: false,
    restricted: false,
  },
  {
    id: 2,
    fileName: 'Burndown.pdf',
    contentType: 'application/pdf',
    size: 1_204_331,
    uploadedByName: 'You',
    uploadedAt: '2026-10-13T10:40:00',
    canDelete: true,
    restricted: true,
  },
];

/** @type { import('@storybook/vue3-vite').Meta<typeof EAttachments> } */
export default {
  title: 'Components/Data/EAttachments',
  component: EAttachments,
  tags: ['autodocs'],
  args: {
    restrictLabel: 'Visible to client users only',
    restrictedLabel: 'Client users only',
  },
  render: (args) => ({
    components: { EAttachments },
    setup: () => ({ args, source: memorySource(FILES) }),
    template: `<EAttachments v-bind="args" :source="source" />`,
  }),
};

export const Playground = {};

/** Sem anexos: só o envio. */
export const Empty = {
  render: (args) => ({
    components: { EAttachments },
    setup: () => ({ args, source: memorySource() }),
    template: `<EAttachments v-bind="args" :source="source" />`,
  }),
};
