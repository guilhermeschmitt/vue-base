import { beforeEach, describe, expect, it } from 'vitest';
import Core from '../src/Core';
import AuthService from '../src/services/AuthService';
import CrudService from '../src/services/CrudService';
import { API_URL, createFakeBackend } from './support/fakeBackend';

class TicketService extends CrudService {
  config() {
    return { baseURL: API_URL, resource: 'public' };
  }
}

let backend;

beforeEach(() => {
  localStorage.clear();
  backend = createFakeBackend();
  Core._baseURL = API_URL;
});

describe('requisição anônima', () => {
  it('não anexa o token, não renova a sessão e não repete no 401', async () => {
    const service = new TicketService();
    Core._auth = new AuthService();
    // Sessão que outra aba abriu, já vencida: numa chamada comum ela seria renovada antes do envio.
    const tokens = backend.issueTokens();
    localStorage.setItem('e-auth-access-token', tokens.accessToken);
    localStorage.setItem('e-auth-expires-at', String(Date.now() - 1000));
    localStorage.setItem('e-auth-refresh-token', tokens.refreshToken);
    backend.routes['GET /public/ticket'] = () => ({ status: 401 });

    await expect(service.request.get('ticket', { anonymous: true })).rejects.toMatchObject({
      response: { status: 401 },
    });

    expect(backend.calls('GET /public/ticket')).toEqual([expect.objectContaining({ token: null })]);
    expect(backend.calls('POST /auth/refresh')).toHaveLength(0);
  });
});
