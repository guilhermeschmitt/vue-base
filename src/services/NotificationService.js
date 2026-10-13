import Core from '../Core';
import ApiService from './ApiService';

/**
 * Caixa de notificações da pessoa logada (sino) — o serviço de notificações do backend (`/inbox` do
 * java-notification), com a URL de `Core.init(..., { notifications: { baseURL } })`. Usado pelo
 * `useNotifications` (estado do sino) e pela tela de todas as notificações da app.
 */
export default class NotificationService extends ApiService {
  config() {
    return { baseURL: Core.options?.notifications?.baseURL ?? '', resource: 'inbox' };
  }

  /** `{ unread, total, latest: [notification] }` — o painel do sino. */
  async getSummary() {
    return (await this.request.get('summary')).data;
  }

  /**
   * Lista paginada (`{ content, total, page, size, unread }`). Filtros: `product`, `category`, `unreadOnly`, `from`/`to`
   * (`"2026-10-13"`, inclusivos), `page` (a partir de 0) e `size`.
   */
  async list(params = {}, signal) {
    return (await this.request.get('', { params, signal })).data;
  }

  /** `{ products: [{ value, label }], categories: [...] }` — opções dos filtros. */
  async getOptions() {
    return (await this.request.get('options')).data;
  }

  /** As que a pessoa acabou de ver ficam lidas; devolve `{ unread }`. */
  async markSeen(ids) {
    return (await this.request.post('seen', { ids })).data;
  }

  async markAllRead() {
    return (await this.request.post('read-all')).data;
  }

  eventsUrl() {
    const { baseURL, resource } = this.config();
    return `${baseURL}/${resource}/events`;
  }
}
