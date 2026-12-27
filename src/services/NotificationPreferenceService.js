import Core from '../Core';
import ApiService from './ApiService';

/**
 * Preferências de notificação da pessoa logada (`/notification-preferences` do java-notification, mesma `baseURL`
 * do sino): canais (sino e e-mail) por categoria.
 */
export default class NotificationPreferenceService extends ApiService {
  config() {
    return { baseURL: Core.options?.notifications?.baseURL ?? '', resource: 'notification-preferences' };
  }

  /** Todas as categorias: `[{ category, categoryLabel, products, inbox, email, requiresChannel }]`. */
  async load() {
    return (await this.request.get('')).data.preferences;
  }

  /** Grava só as enviadas (`[{ category, inbox, email }]`) e devolve todas. */
  async save(preferences) {
    return (await this.request.put('', { preferences })).data.preferences;
  }
}
