import { Component, inject, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { ErpService } from '../../core/services/erp.service';
import { DashboardSummary, StockAlert } from '../../core/models/models';

export function dailyActivity(rows: DashboardSummary['recentMovements']) {
  const counts = new Map<string,number>();
  for(const row of rows) {
    const date = row.createdAt?.slice(0,10);
    if(date) counts.set(date, (counts.get(date) ?? 0) + 1);
  }
  const peak = Math.max(1,...counts.values());
  return [...counts].sort(([a],[b])=>a.localeCompare(b)).map(([day,count])=>({day,count,width:100*count/peak}));
}

export function groupAlerts(alerts: StockAlert[]) {
  const sites = new Map<number,{name:string, low:number, empty:number}>();
  for(const a of alerts){
    const row=sites.get(a.warehouseId) ?? {name:a.warehouseName,low:0,empty:0};
    if(a.alertStatus==='CRITICAL_OUT_OF_STOCK') row.empty++; else row.low++;
    sites.set(a.warehouseId,row);
  }
  return [...sites.values()].sort((a,b)=>b.empty+b.low-a.empty-a.low);
}

@Component({
 selector:'app-dashboard', standalone:true, imports:[CommonModule,RouterModule,MatIconModule],
 changeDetection: ChangeDetectionStrategy.Eager,
 template: `
 <div class="heading">
   <div><h1>Resumen de inventario</h1><p>Existencias, reposición y actividad de tus almacenes</p></div>
   <a routerLink="/movements" class="btn-primary"><mat-icon>add</mat-icon>Nuevo movimiento</a>
 </div>
 @if(failed){<p role="alert">No se pudo cargar el resumen. <button (click)="load()">Reintentar</button></p>}
 @else if(!summary){<p role="status">Cargando inventario…</p>}
 @else {
   <div class="metrics">
    <a routerLink="/kardex" class="metric value"><span>Valor del inventario</span><strong>S/ {{summary.totalInventoryValue|number:'1.2-2'}}</strong><small>Costo promedio ponderado</small></a>
    <a routerLink="/products" class="metric"><span>Productos</span><strong>{{summary.totalProducts}}</strong><small>{{summary.totalWarehouses}} almacenes activos</small><mat-icon>inventory_2</mat-icon></a>
    <a routerLink="/purchases" class="metric"><span>Compras pendientes</span><strong>{{summary.pendingPurchaseOrders}}</strong><small>Ver órdenes</small><mat-icon>shopping_cart</mat-icon></a>
    <a routerLink="/movements" class="metric"><span>Movimientos hoy</span><strong>{{summary.movementsTodayCount}}</strong><small>Ver movimientos</small><mat-icon>swap_vert</mat-icon></a>
   </div>
   @if(chartError){<p role="alert">No se pudieron cargar las alertas. <button (click)="load()">Reintentar</button></p>}
   @else if(!rows){<p role="status">Cargando alertas…</p>}
   @else if(total){
    <div class="charts">
      <section><h2>Alertas de stock</h2>
        <div class="split"><div class="ring" [style.--ratio]="empty*100/total+'%'" aria-hidden="true"><strong>{{total}}<small>Alertas</small></strong></div>
        <div class="legend"><p><i></i>Sin stock <b>{{empty}}</b></p><p><i class="low"></i>Stock bajo <b>{{total-empty}}</b></p>
          <a routerLink="/alerts">Ver alertas →</a></div></div>
      </section>
      <section><h2>Alertas por almacén</h2>
       @for(row of rows; track row){
        <div class="line"><span>{{row.name}}</span><b>{{row.empty+row.low}}</b></div>
        <div class="track" aria-hidden="true"><i [style.width.%]="row.empty*100/max"></i><i class="low" [style.width.%]="row.low*100/max"></i></div>
        <small>{{row.empty}} sin stock · {{row.low}} con stock bajo</small>
       }
      </section>
    </div>
   } @else {<section>Sin alertas de reposición.</section>}
   @if(activity.length){
    <section class="recent">
      <h2>Actividad por fecha</h2>
      <small>Operaciones de la lista reciente, agrupadas por fecha de registro</small>
      @for(item of activity; track item.day){
        <div class="line"><span>{{item.day | date:'dd/MM/yyyy'}}</span><b>{{item.count}}</b></div>
        <div class="track" aria-hidden="true"><i style="background:#0b897c" [style.width.%]="item.width"></i></div>
      }
    </section>
   }
   <section class="recent">
    <div class="heading"><h2>Últimos movimientos</h2><a routerLink="/kardex">Ver Kardex →</a></div>
    @if(summary.recentMovements.length){
      <div class="table-responsive" role="region" aria-label="Últimos movimientos" tabindex="0">
       <table><thead><tr><th>Producto</th><th>Operación</th><th>Almacén</th><th>Cantidad</th><th>Saldo</th></tr></thead>
       <tbody>@for(m of summary.recentMovements; track m.movementNumber){
        <tr><td><strong>{{m.productName}}</strong><small>{{m.movementNumber}}</small></td>
        <td><span class="badge" [class.badge-success]="incoming(m.movementType)" [class.badge-warning]="!incoming(m.movementType)">{{labels[m.movementType] || m.movementType}}</span></td>
        <td>{{m.warehouseName}}</td><td>{{incoming(m.movementType)?'+':'−'}}{{m.quantity|number:'1.0-4'}}</td><td>{{m.newBalance|number:'1.0-4'}}</td></tr>
       }</tbody></table></div>
    } @else {<p>Aún no hay movimientos.</p>}
   </section>
 }
 `,
 styleUrl:'./overview.scss'
})
export class DashboardComponent implements OnInit {
 private erp=inject(ErpService);
 summary?:DashboardSummary;
 activity:ReturnType<typeof dailyActivity>=[];
 failed=false;
 chartError=false;
 rows?:ReturnType<typeof groupAlerts>;
 total=0;
 empty=0;
 max=1;
 labels:Record<string,string>={IN_PURCHASE:'Compra',OUT_SALE:'Venta',TRANSFER_IN:'Traslado recibido',TRANSFER_OUT:'Traslado enviado',ADJUST_IN:'Ajuste positivo',ADJUST_OUT:'Ajuste negativo'};
 incoming(type:string){return ['IN_PURCHASE','TRANSFER_IN','ADJUST_IN'].includes(type);}
 ngOnInit(){this.load();}
 load(){
   this.failed=this.chartError=false;
   this.erp.getDashboardSummary().subscribe({next:r=>{this.summary=r.data;this.activity=dailyActivity(r.data.recentMovements)},error:()=>this.failed=true});
   this.erp.getStockAlerts().subscribe({next:r=>{
     this.rows=groupAlerts(r.data);
     this.total=r.data.length;
     this.empty=this.rows.reduce((n,row)=>n+row.empty,0);
     this.max=Math.max(1,...this.rows.map(row=>row.low+row.empty));
   },error:()=>this.chartError=true});
 }
}
