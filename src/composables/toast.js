import { reactive } from "vue";

// Fila compartilhada (singleton) de toasts — mesmo padrão do useModal.
// `EToast` (src/components/overlay/) é quem renderiza essa fila; precisa
// estar montado uma vez na app hospedeira pra aparecer na tela.
const toasts = reactive([]);

let nextId = 0;
const DEFAULT_LIFE = 4000;

function add(options = {}) {
  const id = ++nextId;

  const toast = {
    id,
    severity: options.severity ?? "info",
    summary: options.summary ?? "",
    detail: options.detail ?? "",
    sticky: options.sticky ?? false,
    life: options.life ?? DEFAULT_LIFE,
  };

  toasts.push(toast);

  if (!toast.sticky) {
    setTimeout(() => remove(id), toast.life);
  }

  return id;
}

function remove(id) {
  const index = toasts.findIndex((toast) => toast.id === id);
  if (index !== -1) toasts.splice(index, 1);
}

function success(detail, summary = "Sucesso") {
  return add({ severity: "success", summary, detail });
}

function error(detail, summary = "Erro") {
  return add({ severity: "error", summary, detail });
}

function info(detail, summary = "Informação") {
  return add({ severity: "info", summary, detail });
}

function warn(detail, summary = "Atenção") {
  return add({ severity: "warn", summary, detail });
}

export function useToast() {
  return {
    toasts,
    add,
    remove,
    success,
    error,
    info,
    warn,
  };
}
