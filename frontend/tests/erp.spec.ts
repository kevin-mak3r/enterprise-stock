import '@angular/compiler';
import { createEnvironmentInjector, EnvironmentInjector, runInInjectionContext } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { expect, it, vi } from 'vitest';
import { ErpService } from '../src/app/core/services/erp.service';
import { environment } from '../src/environments/environment';

const http = { get: vi.fn(), post: vi.fn(), put: vi.fn() };
const injector = createEnvironmentInjector([{provide: HttpClient, useValue: http}], null as unknown as EnvironmentInjector);
const erp = runInInjectionContext(injector, () => new ErpService());
const url = environment.apiUrl;

it.each([
  ['dashboard/summary', () => erp.getDashboardSummary()],
  ['categories', () => erp.getCategories()],
  ['products/9', () => erp.getProductById(9)],
  ['suppliers', () => erp.getSuppliers()],
  ['warehouses', () => erp.getWarehouses()]
] as const)('consulta %s', (path, run) => {
  run();
  expect(http.get).toHaveBeenLastCalledWith(url + '/' + path);
});

it('mantiene filtros con valor cero', () => {
  erp.getProducts({ page: 0, size: 10, search: 'A&B', isActive: 0, categoryId: 1 });
  const [endpoint, options] = http.get.mock.lastCall!;
  expect(endpoint).toBe(url + '/products');
  expect(options.params.get('isActive')).toBe('0');
  expect(options.params.get('page')).toBe('0');
  expect(options.params.get('search')).toBe('A&B');
});

it('distingue actualizar un producto de crear uno', () => {
  const data = { name: 'Test' };
  erp.createProduct(data);
  expect(http.post).toHaveBeenLastCalledWith(url + '/products', data);
  erp.updateProduct(4, data);
  expect(http.put).toHaveBeenLastCalledWith(url + '/products/4', data);
});

it('separa aprobación y recepción parcial', () => {
  erp.approvePurchaseOrder(7);
  expect(http.post).toHaveBeenLastCalledWith(url + '/purchase-orders/7/approve', {});
  const data = {items: [{poItemId: 12, quantityReceived: 3}]};
  erp.receiveGoods(7, data);
  expect(http.post).toHaveBeenLastCalledWith(url + '/purchase-orders/7/receive', data);
});
