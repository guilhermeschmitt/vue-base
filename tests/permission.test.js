import { beforeEach, describe, expect, it } from 'vitest';
// O `Core` vem primeiro, como no `src/index.js`: há um ciclo de imports entre ele e os services.
import '../src/Core';
import { useAppInfo } from '../src/composables/appInfo';
import { hasProduct, isDepartmentManager, usePermission, withProduct } from '../src/composables/permission';
import { expandScreenPermissions } from '../src/utils/screenPermissions';

const { hasPermission } = usePermission();
const { appInfo } = useAppInfo();

const logAs = (user) => {
  appInfo.user = user;
};
const flow = { code: 'FLW' };

beforeEach(() => logAs(null));

describe('hasPermission', () => {
  it('devolve o booleano já resolvido, sem olhar o usuário', () => {
    expect(hasPermission(true)).toBe(true);
    logAs({ role: 'ADMIN' });
    expect(hasPermission(false)).toBe(false);
  });

  it('sem exigência libera, mesmo sem sessão', () => {
    expect(hasPermission(undefined)).toBe(true);
    expect(hasPermission(null)).toBe(true);
    expect(hasPermission([])).toBe(true);
  });

  it('sem sessão nega qualquer exigência', () => {
    expect(hasPermission('USER')).toBe(false);
    expect(hasPermission('USERS:VIEW')).toBe(false);
    expect(hasPermission((user) => user.role === 'USER')).toBe(false);
  });

  it('confere o papel, sozinho ou em lista', () => {
    logAs({ role: 'USER' });
    expect(hasPermission('USER')).toBe(true);
    expect(hasPermission('CLIENT_ADMIN')).toBe(false);
    expect(hasPermission(['CLIENT_ADMIN', 'USER'])).toBe(true);
  });

  it('confere a permissão de tela', () => {
    logAs({ role: 'CLIENT_ADMIN', screens: ['USERS:VIEW'] });
    expect(hasPermission('USERS:VIEW')).toBe(true);
    // O CLIENT_ADMIN não tem atalho.
    expect(hasPermission('USERS:DELETE')).toBe(false);
    expect(hasPermission(['USERS:DELETE', 'USERS:VIEW'])).toBe(true);
  });

  it('libera tudo para o ADMIN', () => {
    logAs({ role: 'ADMIN' });
    expect(hasPermission('USERS:DELETE')).toBe(true);
    expect(hasPermission(() => false)).toBe(true);
  });

  it('nega quando a UF exigida não é a do cliente, inclusive para o ADMIN', () => {
    logAs({ role: 'ADMIN', clientUf: 'PR' });
    expect(hasPermission('USER', 'PR')).toBe(true);
    expect(hasPermission('USER', 'SC')).toBe(false);
  });

  it('aceita uma regra em função, como a de gestor de departamento', () => {
    logAs({ role: 'USER', managedDepartments: [3] });
    expect(hasPermission(isDepartmentManager)).toBe(true);
    logAs({ role: 'USER', managedDepartments: [] });
    expect(hasPermission(isDepartmentManager)).toBe(false);
    logAs({ role: 'CLIENT_ADMIN' });
    expect(hasPermission(isDepartmentManager)).toBe(true);
  });
});

describe('produtos', () => {
  it('hasProduct procura o código entre os produtos do token', () => {
    expect(hasProduct({ products: [flow] }, 'FLW')).toBe(true);
    expect(hasProduct({ products: [flow] }, 'WKT')).toBe(false);
    expect(hasProduct({}, 'FLW')).toBe(false);
    expect(hasProduct(null, 'FLW')).toBe(false);
  });

  it('withProduct exige o produto e a permissão', () => {
    const permission = withProduct('FLW', 'TASKS:VIEW');

    logAs({ role: 'USER', products: [flow], screens: ['TASKS:VIEW'] });
    expect(hasPermission(permission)).toBe(true);
    logAs({ role: 'USER', products: [], screens: ['TASKS:VIEW'] });
    expect(hasPermission(permission)).toBe(false);
    logAs({ role: 'USER', products: [flow], screens: [] });
    expect(hasPermission(permission)).toBe(false);
  });

  it('withProduct sem permissão exige só o produto', () => {
    logAs({ role: 'USER', products: [flow] });
    expect(hasPermission(withProduct('FLW'))).toBe(true);
    expect(hasPermission(withProduct('WKT'))).toBe(false);
  });

  it('withProduct não barra o ADMIN', () => {
    logAs({ role: 'ADMIN', products: [] });
    expect(hasPermission(withProduct('FLW', 'CLIENT_ADMIN'))).toBe(true);
  });
});

describe('expandScreenPermissions', () => {
  it('expande as letras padrão e as ações pelo nome', () => {
    expect(expandScreenPermissions({ USERS: 'VAED', APPROVALS: 'V,APPROVE' })).toEqual([
      'USERS:VIEW',
      'USERS:ADD',
      'USERS:EDIT',
      'USERS:DELETE',
      'APPROVALS:VIEW',
      'APPROVALS:APPROVE',
    ]);
  });

  it('ignora claim ausente ou em formato inesperado', () => {
    expect(expandScreenPermissions(undefined)).toEqual([]);
    expect(expandScreenPermissions('VAED')).toEqual([]);
    expect(expandScreenPermissions({ USERS: 1, TASKS: 'VZ' })).toEqual(['TASKS:VIEW']);
  });
});
