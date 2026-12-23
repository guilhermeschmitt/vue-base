import { ref } from 'vue';
import EModal from './EModal.vue';
import EButton from '../button/EButton.vue';
import EModalContainer from './EModalContainer.vue';
import { useModal } from '../../composables/modal';

/** @type { import('@storybook/vue3-vite').Meta<typeof EModal> } */
export default {
  title: 'Components/Overlay/EModal',
  component: EModal,
  tags: ['autodocs'],
  argTypes: {
    title: { control: 'text' },
    message: { control: 'text' },
    type: { control: 'select', options: ['basic', 'danger', 'success'] },
    size: { control: 'select', options: ['small', 'medium', 'large', 'full'] },
    showFooter: { control: 'boolean' },
    showCancelButton: { control: 'boolean' },
    showConfirmButton: { control: 'boolean' },
    cancelButtonLabel: { control: 'text' },
    confirmButtonLabel: { control: 'text' },
    closable: { control: 'boolean' },
    draggable: { control: 'boolean' },
    loading: { control: 'boolean' },
    blurred: { control: 'boolean' },
  },
  args: {
    title: 'Confirmar ação',
    message: 'Tem certeza que deseja continuar?',
    type: 'basic',
    size: 'medium',
    showFooter: true,
    showCancelButton: true,
    showConfirmButton: true,
    cancelButtonLabel: 'Cancelar',
    confirmButtonLabel: 'Confirmar',
    closable: true,
    draggable: false,
    loading: false,
    blurred: false,
  },
  render: (args) => ({
    components: { EModal, EButton },
    setup() {
      const visible = ref(false);
      return { args, visible };
    },
    template: `
      <div>
        <EButton label="Abrir modal" @click="visible = true" />
        <EModal v-bind="args" v-model:visible="visible" />
      </div>
    `,
  }),
};

export const Playground = {};

export const Danger = {
  args: {
    type: 'danger',
    title: 'Excluir registro',
    message: 'Essa ação não pode ser desfeita. Tem certeza que deseja excluir?',
    confirmButtonLabel: 'Excluir',
  },
};

export const Success = {
  args: {
    type: 'success',
    title: 'Tudo certo!',
    message: 'A operação foi concluída com sucesso.',
    showCancelButton: true,
    confirmButtonLabel: 'Ok',
  },
};

export const Arrastavel = {
  name: 'draggable',
  args: { draggable: true },
};

export const ComBlur = {
  name: 'blurred',
  args: { blurred: true },
};

export const Carregando = {
  args: { loading: true },
};

export const Tamanhos = {
  render: (args) => ({
    components: { EModal, EButton },
    setup() {
      const openSize = ref(null);
      return { args, openSize };
    },
    template: `
      <div style="display: flex; gap: 8px;">
        <EButton label="Small" @click="openSize = 'small'" />
        <EButton label="Medium" @click="openSize = 'medium'" />
        <EButton label="Large" @click="openSize = 'large'" />
        <EButton label="Full" @click="openSize = 'full'" />

        <EModal
          v-bind="args"
          :size="openSize"
          :visible="!!openSize"
          @update:visible="openSize = null"
        />
      </div>
    `,
  }),
};

/** Conteúdo grande demonstra a rolagem própria do `#content`, sem mexer no header/footer. */
export const ConteudoGrande = {
  render: (args) => ({
    components: { EModal, EButton },
    setup() {
      const visible = ref(false);
      const paragraphs = Array.from({ length: 20 }, (_, i) => `Parágrafo ${i + 1} de um conteúdo bem longo.`);
      return { args, visible, paragraphs };
    },
    template: `
      <div>
        <EButton label="Abrir modal" @click="visible = true" />
        <EModal v-bind="args" v-model:visible="visible">
          <p v-for="p in paragraphs" :key="p" style="margin: 0 0 8px;">{{ p }}</p>
        </EModal>
      </div>
    `,
  }),
};

/**
 * Uso imperativo via `useModal()` — não precisa declarar o `<EModal>` na
 * view, só colocar `<EModalContainer />` uma vez (aqui, dentro da própria
 * story pra fins de demonstração).
 */
export const Imperativo = {
  render: () => ({
    components: { EButton, EModalContainer },
    setup() {
      const { onConfirm, onDelete, onSuccess } = useModal();
      const lastAction = ref('');

      function openConfirm() {
        onConfirm({
          title: 'Salvar alterações',
          message: 'Deseja salvar as alterações feitas?',
          onConfirm: () => {
            lastAction.value = 'confirm: salvo';
          },
          onCancel: () => {
            lastAction.value = 'cancel';
          },
        });
      }

      function openDelete() {
        onDelete({
          title: 'Excluir item',
          message: 'Essa ação não pode ser desfeita.',
          confirmButtonLabel: 'Excluir',
          onConfirm: async () => {
            await new Promise((resolve) => setTimeout(resolve, 1000));
            lastAction.value = 'delete: excluído';
          },
        });
      }

      function openSuccess() {
        onSuccess({
          title: 'Feito!',
          message: 'A ação foi concluída.',
          showCancelButton: false,
          confirmButtonLabel: 'Ok',
          onConfirm: () => {
            lastAction.value = 'success: ok';
          },
        });
      }

      return { openConfirm, openDelete, openSuccess, lastAction };
    },
    template: `
      <div>
        <div style="display: flex; gap: 8px;">
          <EButton label="onConfirm" @click="openConfirm" />
          <EButton type="danger" label="onDelete" @click="openDelete" />
          <EButton type="success" label="onSuccess" @click="openSuccess" />
        </div>
        <p v-if="lastAction" style="margin-top: 12px; font-size: 13px; color: var(--e-color-text-secondary);">Última ação: {{ lastAction }}</p>
        <EModalContainer />
      </div>
    `,
  }),
};
