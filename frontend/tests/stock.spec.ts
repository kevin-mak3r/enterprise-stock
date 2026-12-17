import '@angular/compiler';
import { createEnvironmentInjector, EnvironmentInjector, runInInjectionContext } from '@angular/core';
import { of, throwError } from 'rxjs';
import { expect, it, vi } from 'vitest';
import { DashboardComponent } from '../src/app/features/dashboard/dashboard.component';
import { AlertsComponent } from '../src/app/features/alerts/alerts.component';
import { ErpService } from '../src/app/core/services/erp.service';

function setup() {
  const data = ['CRITICAL_OUT_OF_STOCK','WARNING_LOW_STOCK','WARNING_LOW_STOCK']
    .map((alertStatus,i)=>({warehouseId:i%2,warehouseName:'site'+(i%2),alertStatus}));
  const api = {
    getStockAlerts:vi.fn(()=>of({data})),
    getDashboardSummary:vi.fn(()=>of({data:{recentMovements:[],totalProducts:4}}))
  };
  const injector=createEnvironmentInjector([{provide:ErpService,useValue:api}],null as unknown as EnvironmentInjector);
  return runInInjectionContext(injector,()=>({api,home:new DashboardComponent(),alerts:new AlertsComponent()}));
}
it('groups critical and low stock without confusing sites',()=>{
  const {home,alerts}=setup();
  home.ngOnInit();
  alerts.ngOnInit();
  expect([home.total,home.empty,home.max]).toEqual([3,1,2]);
  expect(home.summary?.totalProducts).toBe(4);
  expect([alerts.getCriticalCount(),alerts.getWarningCount()]).toEqual([1,2]);
  expect(home.incoming('TRANSFER_IN')).toBe(true);
  expect(home.incoming('OUT_SALE')).toBe(false);
});
it('handles independent failures and retries with empty data',()=>{
  const {api,home,alerts}=setup();
  const error=throwError(()=>new Error('offline'));
  api.getStockAlerts.mockReturnValueOnce(error).mockReturnValueOnce(error);
  api.getDashboardSummary.mockReturnValueOnce(error);
  home.ngOnInit();
  alerts.ngOnInit();
  expect(home.failed && home.chartError).toBe(true);
  expect(alerts.isLoading).toBe(false);
  api.getStockAlerts.mockReturnValueOnce(of({data:[]}));
  home.load();
  expect([home.failed,home.chartError,home.total,home.max]).toEqual([false,false,0,1]);
  alerts.loadAlerts();
  expect(alerts.getWarningCount()).toBe(2);
});
