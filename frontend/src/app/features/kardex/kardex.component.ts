import { FullValueDirective } from '../../full-value.directive';
import { ChangeDetectionStrategy } from '@angular/core';
import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ErpService } from '../../core/services/erp.service';
import { KardexReportItem, Product, Warehouse } from '../../core/models/models';

@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
  selector: 'app-kardex',
  standalone: true,
  imports: [FullValueDirective, CommonModule, ReactiveFormsModule, MatIconModule, MatButtonModule, MatProgressSpinnerModule],
  template: `
    <div class="kardex-page">
      <!-- HEADER -->
      <div class="page-header">
        <div>
          <h1>Kardex valorizado</h1>
          <p>Auditoría histórica de movimientos cronológicos de inventario y saldos calculados</p>
        </div>
      </div>

      <!-- BARRA DE FILTROS -->
      <div class="erp-card filter-card" [formGroup]="filterForm">
        <div class="filter-group">
          <mat-icon>warehouse</mat-icon>
          <select appFullValue aria-label="Almacén" formControlName="warehouseId" class="filter-ctrl">
            <option [ngValue]="null">Todos los Almacenes</option>
            <option *ngFor="let w of warehouses" [ngValue]="w.warehouseId">{{ w.name }}</option>
          </select>
        </div>

        <div class="filter-group">
          <mat-icon>inventory_2</mat-icon>
          <select appFullValue aria-label="Producto" formControlName="productId" class="filter-ctrl">
            <option [ngValue]="null">Todos los Productos</option>
            <option *ngFor="let p of products" [ngValue]="p.productId">[{{ p.sku }}] {{ p.name }}</option>
          </select>
        </div>

        <div class="filter-group">
          <mat-icon>filter_list</mat-icon>
          <select appFullValue aria-label="Tipo de movimiento" formControlName="movementType" class="filter-ctrl">
            <option value="">Todos los Tipos</option>
            <option value="IN_PURCHASE">Compras (Entradas)</option>
            <option value="OUT_SALE">Ventas (Salidas)</option>
            <option value="TRANSFER_IN">Transferencia Entrada</option>
            <option value="TRANSFER_OUT">Transferencia Salida</option>
            <option value="ADJUST_IN">Ajustes Positivos</option>
            <option value="ADJUST_OUT">Ajustes Negativos</option>
          </select>
        </div>

        <button class="btn-primary" (click)="loadKardex()">
          <mat-icon>search</mat-icon>
          <span>Filtrar</span>
        </button>
      </div>

      <!-- TABLA KARDEX -->
      <div class="erp-card table-card">
        <div class="loading-state" role="status" *ngIf="isLoading">
          <mat-spinner aria-label="Procesando" diameter="35"></mat-spinner>
          <span>Consultando registros de Kardex en Oracle...</span>
        </div>

        <div class="table-responsive" role="region" aria-label="Resultados, desplazamiento horizontal" tabindex="0" *ngIf="!isLoading">
          <table>
            <thead>
              <tr>
                <th scope="col">Fecha / Hora</th>
                <th scope="col">N° Movimiento</th>
                <th scope="col">SKU</th>
                <th scope="col">Producto</th>
                <th scope="col">Almacén</th>
                <th scope="col">Operación</th>
                <th scope="col">Entrada</th>
                <th scope="col">Salida</th>
                <th scope="col">Costo Unit.</th>
                <th scope="col">Saldo Ant.</th>
                <th scope="col">Saldo Nuevo</th>
                <th scope="col">Usuario</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let item of kardexItems">
                <td><span class="mono-text">{{ item.movementDate | date:'dd/MM/yyyy HH:mm' }}</span></td>
                <td><span class="mono-text">{{ item.movementNumber }}</span></td>
                <td><span class="sku-tag">{{ item.sku }}</span></td>
                <td><strong>{{ item.productName }}</strong></td>
                <td>{{ item.warehouseName }}</td>
                <td>
                  <span class="badge" [ngClass]="getBadgeClass(item.movementType)">
                    {{ item.movementType }}
                  </span>
                </td>
                <td>
                  <span class="text-green font-bold" *ngIf="item.qtyIn > 0">+{{ item.qtyIn | number:'1.2-2' }}</span>
                  <span class="text-muted" *ngIf="item.qtyIn === 0">—</span>
                </td>
                <td>
                  <span class="text-danger font-bold" *ngIf="item.qtyOut > 0">-{{ item.qtyOut | number:'1.2-2' }}</span>
                  <span class="text-muted" *ngIf="item.qtyOut === 0">—</span>
                </td>
                <td>S/ {{ item.unitCost | number:'1.2-2' }}</td>
                <td>{{ item.previousBalance | number:'1.2-2' }}</td>
                <td><strong>{{ item.newBalance | number:'1.2-2' }}</strong></td>
                <td><span class="user-chip">{{ item.operatorUser }}</span></td>
              </tr>
              <tr *ngIf="kardexItems.length === 0">
                <td colspan="12" class="text-center py-4">No se encontraron movimientos para los filtros seleccionados.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .kardex-page { display: flex; flex-direction: column; gap: 20px; }
    .page-header { h1 { font-size: 1.5rem; font-weight: 700; } p { font-size: 0.85rem; color: var(--text-muted); } }

    .filter-card {
      display: flex;
      gap: 16px;
      align-items: center;
      flex-wrap: wrap;
      padding: 14px 20px;

      .filter-group {
        display: flex;
        align-items: center;
        gap: 8px;
        background: var(--bg-app);
        border: 1px solid var(--border-color);
        border-radius: 8px;
        padding: 6px 12px;
        min-width: 200px;
        flex: 1;

        mat-icon { color: var(--text-muted); font-size: 20px; width: 20px; height: 20px; }

        .filter-ctrl {
          border: none;
          background: transparent;
          color: var(--text-main);
          width: 100%;
          outline: none;
          font-size: 0.875rem;
        }
      }
    }

    .sku-tag {
      font-family: monospace;
      font-size: 0.8rem;
      background: rgba(37, 99, 235, 0.08);
      color: var(--ink-blue);
      padding: 2px 6px;
      border-radius: 4px;
      font-weight: 600;
    }

    .user-chip {
      font-size: 0.75rem;
      color: var(--text-muted);
    }

    .mono-text { font-family: monospace; font-size: 0.78rem; }
    .font-bold { font-weight: 700; }
    .text-green { color: var(--ink-green); }
    .text-danger { color: var(--ink-red); }
    .text-muted { color: #94a3b8; }
    .text-center { text-align: center; }
    .py-4 { padding: 16px; }
  `]
})
export class KardexComponent implements OnInit {
  private erpService = inject(ErpService);
  private fb = inject(FormBuilder);

  kardexItems: KardexReportItem[] = [];
  warehouses: Warehouse[] = [];
  products: Product[] = [];
  isLoading = true;

  filterForm: FormGroup = this.fb.group({
    warehouseId: [null],
    productId: [null],
    movementType: ['']
  });

  ngOnInit(): void {
    this.erpService.getWarehouses().subscribe({ next: res => this.warehouses = res.data });
    this.erpService.getProducts({ size: 100 }).subscribe({ next: res => this.products = res.data.content });
    this.loadKardex();
  }

  loadKardex(): void {
    this.isLoading = true;
    const f = this.filterForm.value;

    this.erpService.getKardex({
      warehouseId: f.warehouseId || undefined,
      productId: f.productId || undefined,
      movementType: f.movementType || undefined,
      size: 50
    }).subscribe({
      next: (res) => {
        this.kardexItems = res.data.content;
        this.isLoading = false;
      },
      error: () => this.isLoading = false
    });
  }

  getBadgeClass(type: string): string {
    if (type.startsWith('IN_') || type === 'TRANSFER_IN') return 'badge-success';
    if (type.startsWith('OUT_') || type === 'TRANSFER_OUT') return 'badge-danger';
    return 'badge-warning';
  }
}
