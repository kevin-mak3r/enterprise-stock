import '@angular/compiler';
import { expect, it } from 'vitest';
import { groupAlerts } from '../src/app/features/dashboard/dashboard.component';
import type { StockAlert } from '../src/app/core/models/models';

function alert(warehouseId: number, empty = false) {
  return {warehouseId, warehouseName:'Central', alertStatus:empty ? 'CRITICAL_OUT_OF_STOCK' : 'WARNING_LOW_STOCK'} as StockAlert;
}
it('handles inventory without alerts', () => expect(groupAlerts([])).toEqual([]));
it('keeps sites with matching names separate and sorts by total alerts', () => {
  expect(groupAlerts([alert(1), alert(2,true), alert(2)])).toEqual([
    {name:'Central',empty:1,low:1}, {name:'Central',empty:0,low:1}
  ]);
});
import { dailyActivity } from '../src/app/features/dashboard/dashboard.component';
import type { InventoryMovement } from '../src/app/core/models/models';
it('orders daily movement counts and scales bars to the busiest date', () => {
  const rows = ['2026-11-02','2026-11-01','2026-11-02'].map(day=>({createdAt:day+'T10:00:00'} as InventoryMovement));
  expect(dailyActivity(rows)).toEqual([{day:'2026-11-01',count:1,width:50},{day:'2026-11-02',count:2,width:100}]);
  expect(dailyActivity([])).toEqual([]);
});
