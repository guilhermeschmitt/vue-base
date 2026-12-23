import { reactive } from 'vue';

// Estado compartilhado (singleton) do modal imperativo — só existe UM modal
// desses por vez na aplicação. `EModalContainer` (src/components/overlay/)
// é quem efetivamente renderiza esse estado; precisa estar montado em
// algum lugar da app hospedeira (ex.: uma vez no App.vue raiz) para que
// onConfirm/onDelete/onSuccess tenham algum efeito visual.
function createDefaultState() {
  return {
    visible: false,
    type: 'basic',
    title: '',
    message: '',
    showFooter: true,
    showCancelButton: true,
    showConfirmButton: true,
    // vazio de propósito: deixa o EModal decidir o default certo ("Cancelar"
    // ou "Fechar") de acordo com o "type" de cada abertura.
    cancelButtonLabel: '',
    confirmButtonLabel: 'Confirmar',
    closable: true,
    draggable: false,
    size: 'medium',
    loading: false,
    blurred: false,
  };
}

const state = reactive(createDefaultState());

let onConfirmCallback = null;
let onCancelCallback = null;

function open(type, options = {}) {
  const { onConfirm, onCancel, ...rest } = options;

  Object.assign(state, createDefaultState(), rest, { type, visible: true });

  onConfirmCallback = typeof onConfirm === 'function' ? onConfirm : null;
  onCancelCallback = typeof onCancel === 'function' ? onCancel : null;
}

function close() {
  state.visible = false;
}

async function handleConfirm() {
  if (!onConfirmCallback) {
    close();
    return;
  }

  try {
    state.loading = true;
    await onConfirmCallback();
    // Confirmado: fechar depois disso não é mais "cancelar".
    onCancelCallback = null;
    close();
  } finally {
    state.loading = false;
  }
}

// Botão "Cancelar" e também qualquer outro jeito de dispensar o modal (X, Esc, clique fora — o
// EModalContainer liga o `close` aqui). Roda o `onCancel` uma vez só: o "Cancelar" emite `cancel`
// e depois `close`.
function handleCancel() {
  const callback = onCancelCallback;
  onCancelCallback = null;
  if (callback) callback();
  close();
}

export function useModal() {
  return {
    modalState: state,

    /** Abre um modal padrão (`type: "basic"`) — recebe as mesmas props do EModal, mais `onConfirm`/`onCancel`. */
    onConfirm: (options) => open('basic', options),

    /** Abre um modal de confirmação destrutiva (`type: "danger"`) — recebe as mesmas props do EModal, mais `onConfirm`/`onCancel`. */
    onDelete: (options) => open('danger', options),

    /** Abre um modal de sucesso (`type: "success"`) — recebe as mesmas props do EModal, mais `onConfirm`/`onCancel`. */
    onSuccess: (options) => open('success', options),

    close,
    handleConfirm,
    handleCancel,
  };
}
