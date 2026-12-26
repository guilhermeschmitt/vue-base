import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils';
import { createMemoryHistory, createRouter } from 'vue-router';
import '../src/Core';
import EDeleteButton from '../src/components/button/EDeleteButton.vue';
import ETable from '../src/components/data/ETable.vue';
import CrudService from '../src/services/CrudService';
import { useModal } from '../src/composables/modal';
import { useToast } from '../src/composables/toast';
import { API_URL, createFakeBackend } from './support/fakeBackend';

class ProductService extends CrudService {
  config() {
    return { baseURL: API_URL, resource: 'products' };
  }
}

const modal = useModal();
const { toasts } = useToast();

const businessError = { status: 409, message: 'Business error: the product is in use' };

let backend;

enableAutoUnmount(afterEach);

beforeEach(() => {
  backend = createFakeBackend();
  toasts.length = 0;
  modal.close();
});

async function mountTable(props = {}) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/', name: 'admin.products.list', component: { render: () => null } }],
  });
  router.push('/');
  await router.isReady();

  const service = new ProductService();
  vi.spyOn(service, 'loadCollection').mockResolvedValue({ content: [{ id: 7, name: 'Cadeira' }], totalElements: 1 });

  const wrapper = mount(ETable, {
    props: { service, tableHeaders: [{ label: 'Name', field: 'name' }], ...props },
    global: { plugins: [router] },
  });
  await flushPromises();
  return { wrapper, service };
}

// Clica em excluir na linha e confirma no modal.
async function confirmDelete(wrapper) {
  await wrapper.findComponent(EDeleteButton).find('button').trigger('click');
  await modal.handleConfirm();
  // A exclusão termina depois da resposta do back-end falso; o aviso é o sinal disso.
  await vi.waitFor(() => expect(toasts).not.toHaveLength(0));
  await flushPromises();
}

describe('CrudService.deleteRecord', () => {
  it('rejeita com o corpo de erro da API', async () => {
    backend.routes['DELETE /products/7'] = () => ({ status: 409, data: businessError });

    await expect(new ProductService().deleteRecord(7)).rejects.toEqual(businessError);
  });
});

describe('exclusão pela tabela', () => {
  it('só exclui depois da confirmação', async () => {
    const { wrapper } = await mountTable();

    await wrapper.findComponent(EDeleteButton).find('button').trigger('click');

    expect(modal.modalState.visible).toBe(true);
    expect(backend.calls('DELETE /products/7')).toHaveLength(0);
  });

  it('avisa o sucesso e recarrega a lista', async () => {
    backend.routes['DELETE /products/7'] = () => ({ status: 200 });
    const { wrapper, service } = await mountTable();

    await confirmDelete(wrapper);

    expect(toasts.map((toast) => toast.severity)).toEqual(['success']);
    expect(service.loadCollection).toHaveBeenCalledTimes(2);
  });

  it('na falha mostra a mensagem da API, sem anunciar sucesso nem recarregar', async () => {
    backend.routes['DELETE /products/7'] = () => ({ status: 409, data: businessError });
    const { wrapper, service } = await mountTable();

    await confirmDelete(wrapper);

    expect(toasts).toMatchObject([{ severity: 'error', detail: 'The product is in use.' }]);
    expect(service.loadCollection).toHaveBeenCalledTimes(1);
    expect(wrapper.text()).toContain('Cadeira');
    expect(modal.modalState.visible).toBe(false);
  });

  it('usa a mensagem padrão quando o erro não é de negócio', async () => {
    backend.routes['DELETE /products/7'] = () => ({ status: 500, data: { status: 500, message: 'NullPointer' } });
    const { wrapper } = await mountTable();

    await confirmDelete(wrapper);

    expect(toasts).toMatchObject([{ severity: 'error', detail: 'Não foi possível excluir o registro.' }]);
  });

  it('trata também a falha do onDeleteRecord próprio', async () => {
    const onDeleteRecord = vi.fn().mockRejectedValue(businessError);
    const { wrapper } = await mountTable({ onDeleteRecord });

    await confirmDelete(wrapper);

    expect(onDeleteRecord).toHaveBeenCalledWith(7);
    expect(toasts).toMatchObject([{ severity: 'error', detail: 'The product is in use.' }]);
  });
});
