import { onBeforeMount, onMounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useValidation } from "./validation";
import { useToast } from "./toast";
import { useModal } from "./modal";
import { get, isFunction } from "lodash";

export function useForm({
  structure,
  validation,
  emit,
  service = {},
  submitCallback,
  afterLoadCallback,
  validationContext,
  beforeLoad,
  afterLoad,
  beforeSubmit,
  afterSubmit,
}) {
  const route = useRoute();
  const router = useRouter();
  const toast = useToast();
  const modal = useModal();

  const state = ref(null);
  const loaded = ref(false);
  const loading = ref(false);
  const form = ref({ ...structure });
  const formSnapshot = ref(JSON.stringify(form.value));

  function isDirty() {
    return JSON.stringify(form.value) !== formSnapshot.value;
  }

  function markAsPristine() {
    formSnapshot.value = JSON.stringify(form.value);
  }

  const { validate, errors, isValid, clearErrors } = useValidation({
    schema: validation,
    data: form,
    additionalContext: validationContext,
  });

  function onCancel(windowClose = false) {
    if (windowClose) {
      return window.close();
    }

    if (state.value !== "VIEW" && isDirty()) {
      modal.onDelete({
        title: "Sair sem salvar?",
        message: "Você tem alterações não salvas. Se sair agora, elas serão perdidas.",
        confirmButtonLabel: "Sair sem salvar",
        cancelButtonLabel: "Continuar editando",
        onConfirm: () => goBack(),
      });
      return;
    }

    goBack();
  }

  function goBack() {
    if (emit) {
      emit("cancel");
    } else {
      router.go(-1);
    }
  }

  function reset() {
    form.value = { ...structure };
    clearErrors();
    markAsPristine();
  }

  async function onSubmit(params) {
    try {
      if (loading.value) return false;

      loading.value = true;
      let record = { ...form.value };

      await validate();

      if (!isValid.value) return false;

      if (isFunction(beforeSubmit)) {
        record = await beforeSubmit(record, params);
      }

      if (isFunction(submitCallback)) {
        await submitCallback(record, params);
      } else if (isFunction(service.submitForm)) {
        await service.submitForm(record, params);
      } else {
        if (state.value === "INSERT") await insert();
        else await update();
      }

      return true;
    } catch (error) {
      toast.error("Não foi possível salvar o registro.");
      return false;
    } finally {
      loading.value = false;
    }
  }

  async function load(id) {
    form.value = await service.loadRecord(id);
    if (isFunction(afterLoadCallback)) await afterLoadCallback(form.value);

    loaded.value = true;
  }

  async function insert() {
    let record = { ...form.value };
    try {
      const response = await service.insertRecord(record);

      if (isFunction(afterSubmit)) record = await afterSubmit(response);

      toast.success("Registro incluído com sucesso.");
      router.go(-1);
      return Promise.resolve();
    } catch (error) {
      return Promise.reject(error);
    }
  }

  async function update() {
    let record = { ...form.value };
    try {
      const response = await service.updateRecord(record.id, record);

      if (isFunction(afterSubmit)) record = await afterSubmit(response);

      toast.success("Registro alterado com sucesso.");
      router.go(-1);
      return Promise.resolve();
    } catch (error) {
      return Promise.reject(error);
    }
  }

  function setLoading(bool) {
    loading.value = bool;
  }

  onBeforeMount(() => {
    state.value = route.meta.state;

    if (!state.value) {
      const stateName = route.name.split(".").pop();

      if (stateName.includes("create")) {
        state.value = "INSERT";
      } else if (stateName.includes("edit")) {
        state.value = "EDIT";
      } else {
        state.value = "VIEW";
      }
    }
  });

  onMounted(async () => {
    const id = get(route.params, "id", null);

    loading.value = true;
    try {
      if (isFunction(beforeLoad)) {
        await beforeLoad(id);
      } else if (isFunction(service.beforeLoad)) {
        await service.beforeLoad(id);
      }

      if (id && ["EDIT", "VIEW"].includes(state.value)) {
        await load(id);
      } else if (state.value === "INSERT") {
        loaded.value = true;
      }

      if (isFunction(afterLoad)) {
        await afterLoad({ ...form.value });
      } else if (isFunction(service.afterLoad)) {
        await service.afterLoad({ ...form.value });
      }

      markAsPristine();
    } catch (error) {
      toast.error("Não foi possível carregar o registro.");
    } finally {
      loading.value = false;
    }
  });

  return {
    form,
    loading,
    loaded,
    state,
    onSubmit,
    onCancel,
    validate,
    errors,
    reset,
    clearErrors,
    isValid,
    setLoading,
  };
}
