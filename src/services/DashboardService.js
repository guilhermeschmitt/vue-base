import CrudService from './CrudService';

/**
 * Dashboards (`/dashboards` de um serviço com o motor da java-base; contrato em `tarefas/105-108-contrato-api.md`, na
 * raiz da plataforma). Cada produto estende com o seu `config()` (`{ baseURL, resource: 'dashboards' }`).
 */
export default class DashboardService extends CrudService {
  /** `{ mine: [], shared: [] }`. */
  async getDashboards() {
    return (await this.request.get('')).data;
  }

  async getDashboard(id) {
    return (await this.request.get(`${id}`)).data;
  }

  /** `body` = `{ name, blocks, visibility, sharedWith }`. */
  async createDashboard(body) {
    return (await this.request.post('', body)).data;
  }

  async updateDashboard(id, body) {
    return (await this.request.put(`${id}`, body)).data;
  }

  async deleteDashboard(id) {
    await this.request.delete(`${id}`);
  }

  /** A dashboard que abre na aba, para quem pede. */
  async setDefault(id, value) {
    if (value) await this.request.put(`${id}/default`);
    else await this.request.delete(`${id}/default`);
  }
}
