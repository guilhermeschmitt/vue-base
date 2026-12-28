import CrudService from './CrudService';

/**
 * Relatórios (`/reports` de um serviço com o motor da java-base; contrato em `tarefas/87-94-contrato-api.md`, na raiz
 * da plataforma): catálogo, execução, CSV e Excel, relatórios salvos e padrão, clonagem e compartilhamento. Cada
 * produto estende com o seu `config()` (`{ baseURL, resource: 'reports' }`).
 */
export default class ReportService extends CrudService {
  /** `{ subjects, canPublish, maxRows }`. */
  async getCatalog() {
    return (await this.request.get('catalog')).data;
  }

  /** `{ columns, rows, truncated }`; `body` = `{ definition, period: { from, to } }`. */
  async run(body) {
    return (await this.request.post('run', body)).data;
  }

  /**
   * O mesmo resultado em arquivo (`format` = `csv` ou `xlsx`): `{ blob, truncated }`. O erro volta com o corpo lido
   * (a resposta pedida é binária).
   */
  async runFile(format, body) {
    try {
      const response = await this.request.post(`run/${format}`, body, { responseType: 'blob' });
      return { blob: response.data, truncated: response.headers?.['x-report-truncated'] === 'true' };
    } catch (error) {
      const data = error?.response?.data;
      if (data instanceof Blob) {
        try {
          error.response.data = JSON.parse(await data.text());
        } catch {
          // Resposta sem JSON (proxy, queda): fica a mensagem padrão de quem chamou.
        }
      }
      throw error;
    }
  }

  /** `{ standard: [], mine: [], shared: [] }`. */
  async getSaved() {
    return (await this.request.get('saved')).data;
  }

  async getReport(id) {
    return (await this.request.get(`saved/${id}`)).data;
  }

  /** `body` = `{ name, description, definition, visibility, sharedWith }`. */
  async createReport(body) {
    return (await this.request.post('saved', body)).data;
  }

  async updateReport(id, body) {
    return (await this.request.put(`saved/${id}`, body)).data;
  }

  async deleteReport(id) {
    await this.request.delete(`saved/${id}`);
  }

  /** Cópia privada de um relatório salvo (`id`) ou padrão (`key`). */
  async clone({ id, key }) {
    return (await this.request.post(id ? `saved/${id}/clone` : `standard/${key}/clone`)).data;
  }

  /** Com quem dá pra compartilhar: `[{ id, name }]`. */
  async getShareOptions() {
    return (await this.request.get('share-options')).data;
  }
}
