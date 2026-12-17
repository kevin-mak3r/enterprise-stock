import '@angular/compiler';
import {createEnvironmentInjector, EnvironmentInjector, runInInjectionContext} from '@angular/core';
import {FormBuilder} from '@angular/forms';
import {of, throwError} from 'rxjs';
import {it, expect, vi} from 'vitest';
import {PurchasesComponent} from '../src/app/features/purchases/purchases.component';
import {TransfersComponent} from '../src/app/features/transfers/transfers.component';
import {ErpService} from '../src/app/core/services/erp.service';
import {NotificationService} from '../src/app/core/services/notification.service';

import {AuthService} from '../src/app/core/services/auth.service';
function fixture(role = 'ROLE_ADMIN') {
  const page = () => of({data:{content:[]}});
  const ok = () => of({data:{poNumber:'P1'}});
  const service = {
    getProducts:page, getSuppliers:()=>of({data:[]}), getWarehouses:()=>of({data:[]}),
    getPurchaseOrders:vi.fn(page), getStockTransfers:vi.fn(page),
    createPurchaseOrder:vi.fn(ok), approvePurchaseOrder:vi.fn(ok), receiveGoods:vi.fn(ok),
    createStockTransfer:vi.fn(ok), completeStockTransfer:vi.fn(ok)
  };
  const injector=createEnvironmentInjector([{provide:AuthService,useValue:{hasRole:(r:string)=>r===role}},FormBuilder, {provide:ErpService,useValue:service},
    {provide:NotificationService,useValue:{success:vi.fn(),error:vi.fn()}}],null as unknown as EnvironmentInjector);
  return runInInjectionContext(injector,()=>({service,p:new PurchasesComponent(),t:new TransfersComponent()}));
}
const order:any={poId:7,items:[{poItemId:11,quantityOrdered:1,quantityReceived:1},
  {poItemId:12,quantityOrdered:5,quantityReceived:2}]};

it('omite renglones recibidos y registra una recepción parcial',()=>{
  const {p,service}=fixture();
  p.openReceiveModal(order);
  p.receiveItemsArray.at(1).patchValue({quantityReceived:2});
  p.submitReceive();
  expect(service.receiveGoods).toHaveBeenCalledWith(7,expect.objectContaining({items:[{poItemId:12,quantityReceived:2}]}));
  expect(p.showReceiveModal).toBe(false);
});
it.each([-1,0,4,0.00001])('impide recepción inválida %s',qty=>{
  const {p,service}=fixture();
  p.openReceiveModal(order);
  p.receiveItemsArray.at(1).patchValue({quantityReceived:qty});
  p.submitReceive();
  expect(service.receiveGoods).not.toHaveBeenCalled();
});
it('conserva el formulario si falla la recepción',()=>{
  const {p,service}=fixture();
  service.receiveGoods.mockReturnValueOnce(throwError(()=>new Error('conflict')));
  p.openReceiveModal(order);
  p.submitReceive();
  expect(p.showReceiveModal).toBe(true);
  expect(p.isReceiving).toBe(false);
});
it('crea y aprueba una compra y actualiza el listado',()=>{
  const {p,service}=fixture();
  p.ngOnInit();
  p.openCreateModal();
  p.savePo();
  expect(service.createPurchaseOrder).not.toHaveBeenCalled();
  p.poForm.patchValue({supplierId:1,targetWarehouseId:2});
  p.itemsArray.at(0).patchValue({productId:1,quantity:2,unitPrice:5});
  p.savePo();
  expect(service.createPurchaseOrder).toHaveBeenCalledOnce();
  p.approvePo(3);
  expect(service.approvePurchaseOrder).toHaveBeenCalledWith(3);
  expect(service.getPurchaseOrders).toHaveBeenCalledTimes(3);
});
it('crea y completa una transferencia entre almacenes distintos',()=>{
  const {t,service}=fixture();
  t.ngOnInit();
  t.openCreateModal();
  t.addItem();
  t.removeItem(1);
  t.transferForm.patchValue({sourceWarehouseId:1,destinationWarehouseId:1});
  t.itemsArray.at(0).patchValue({productId:1,quantity:2});
  t.saveTransfer();
  expect(service.createStockTransfer).not.toHaveBeenCalled();
  t.transferForm.patchValue({destinationWarehouseId:2});
  t.saveTransfer();
  expect(service.createStockTransfer).toHaveBeenCalledOnce();
  t.completeTransfer(9);
  expect(service.completeStockTransfer).toHaveBeenCalledWith(9);
  expect(service.getStockTransfers).toHaveBeenCalledTimes(3);
});

it('restricts purchase and transfer controls to managers and admins',()=>{
  for (const role of ['ROLE_ADMIN','ROLE_MANAGER','ROLE_OPERATOR','']) {
    const {p,t}=fixture(role);
    const expected=['ROLE_ADMIN','ROLE_MANAGER'].includes(role);
    expect(p.canManage).toBe(expected);
    expect(t.canManage).toBe(expected);
  }
});
