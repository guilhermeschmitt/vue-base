import { onBeforeMount, onBeforeUnmount, onMounted, ref } from 'vue';
import { onBeforeRouteLeave, useRoute, useRouter } from 'vue-router';
import { useValidation } from './validation';
import { useToast } from './toast';
import { useModal } from './modal';
import { get, isFunction } from 'lodash';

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

  function hasUnsavedChanges() {
    return state.value !== 'VIEW' && isDirty();
  }

  // Usado tanto pelo botão Cancelar (`onCancel`) quanto pelo guard de saída
  // de rota (`onBeforeRouteLeave`, abaixo) — mesmo modal, duas origens
  // diferentes de "o usuário está tentando sair com alterações não salvas".
  // Devolve uma Promise<boolean> (não usa onConfirm/onCancel do useModal
  // direto) porque o guard do vue-router precisa de um valor — `true`
  // libera a navegação, `false` cancela — e não só de um callback disparado
  // depois.
  function confirmDiscardChanges() {
    return new Promise((resolve) => {
      modal.onDelete({
        title: 'Sair sem salvar?',
        message: 'Você tem alterações não salvas. Se sair agora, elas serão perdidas.',
        confirmButtonLabel: 'Sair sem salvar',
        cancelButtonLabel: 'Continuar editando',
        onConfirm: () => resolve(true),
        onCancel: () => resolve(false),
      });
    });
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

    if (hasUnsavedChanges()) {
      confirmDiscardChanges().then((confirmed) => {
        if (!confirmed) return;
        // Marca como pristine antes de navegar: `goBack()` passa pelo
        // mesmo guard de rota (`onBeforeRouteLeave`, abaixo), que reabriria
        // o mesmo modal de novo se `isDirty()` ainda fosse `true` aqui.
        markAsPristine();
        goBack();
      });
      return;
    }

    goBack();
  }

  function goBack() {
    if (emit) {
      emit('cancel');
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
        if (state.value === 'INSERT') await insert();
        else await update();
      }

      return true;
    } catch (error) {
      toast.error('Não foi possível salvar o registro.');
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

      toast.success('Registro incluído com sucesso.');
      // Sem isso, o guard de saída de rota (abaixo) acharia que ainda há
      // alterações não salvas (o registro recém-incluído difere do
      // `formSnapshot` vazio inicial) e perguntaria de novo, por cima de um
      // salvamento que já aconteceu com sucesso.
      markAsPristine();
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

      toast.success('Registro alterado com sucesso.');
      // Mesmo motivo do `insert()`: evita o guard de saída de rota
      // perguntar de novo sobre um salvamento que já aconteceu.
      markAsPristine();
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
      const stateName = route.name.split('.').pop();

      if (stateName.includes('create')) {
        state.value = 'INSERT';
      } else if (stateName.includes('edit')) {
        state.value = 'EDIT';
      } else {
        state.value = 'VIEW';
      }
    }
  });

  onMounted(async () => {
    const id = get(route.params, 'id', null);

    loading.value = true;
    try {
      if (isFunction(beforeLoad)) {
        await beforeLoad(id);
      } else if (isFunction(service.beforeLoad)) {
        await service.beforeLoad(id);
      }

      if (id && ['EDIT', 'VIEW'].includes(state.value)) {
        await load(id);
      } else if (state.value === 'INSERT') {
        loaded.value = true;
      }

      if (isFunction(afterLoad)) {
        await afterLoad({ ...form.value });
      } else if (isFunction(service.afterLoad)) {
        await service.afterLoad({ ...form.value });
      }

      markAsPristine();
    } catch (error) {
      toast.error('Não foi possível carregar o registro.');
    } finally {
      loading.value = false;
    }
  });

  // Cobre navegação que não passa pelo botão Cancelar (`onCancel`, acima) —
  // clique num item do menu, botão voltar do navegador, um <RouterLink>
  // qualquer na página. Mesmo modal, resolvido como Promise<boolean> pra
  // servir de valor de retorno do guard (`true` libera, `false` cancela).
  onBeforeRouteLeave(() => {
    if (!hasUnsavedChanges()) return true;
    return confirmDiscardChanges();
  });

  // Cobre fechar a aba/janela ou recarregar a página — `onBeforeRouteLeave`
  // não dispara nesses casos (não é navegação do vue-router). Não dá pra
  // mostrar o modal aqui (o navegador ignora UI custom nesse evento); só dá
  // pra pedir pro próprio navegador exibir o prompt nativo dele.
  function handleBeforeUnload(event) {
    if (!hasUnsavedChanges()) return;
    event.preventDefault();
    event.returnValue = '';
  }

  onMounted(() => {
    window.addEventListener('beforeunload', handleBeforeUnload);
  });

  onBeforeUnmount(() => {
    window.removeEventListener('beforeunload', handleBeforeUnload);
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
    isDirty,
    hasUnsavedChanges,
    // Exposto pra quem salva por conta própria (ex.: um EStepper que grava
    // a cada passo, sem passar por `onSubmit`) marcar o estado atual como
    // salvo — senão o guard de saída de rota perguntaria de novo.
    markAsPristine,
  };
}
