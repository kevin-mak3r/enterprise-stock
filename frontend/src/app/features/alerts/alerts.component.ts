import { ChangeDetectionStrategy } from '@angular/core';
import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ErpService } from '../../core/services/erp.service';
import { StockAlert } from '../../core/models/models';

@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
  selector: 'app-alerts',
  standalone: true,
  imports: [CommonModule, RouterModule, MatIconModule, MatButtonModule, MatProgressSpinnerModule],
  template: `
    <div class="alerts-page">
      <!-- HEADER -->
      <div class="page-header">
        <div>
          <h1>Alertas de stock</h1>
          <p>Detección automática de quiebres de inventario y sugerencias de reabastecimiento</p>
        </div>
      </div>

      <!-- BANNER DE RESUMEN -->
      <div class="alert-summary-banner" *ngIf="alerts.length > 0">
        <div class="summary-item">
          <mat-icon class="text-danger">error</mat-icon>
          <div>
            <h3>{{ getCriticalCount() }} Productos Agotados</h3>
            <span>Requieren compra urgente</span>
          </div>
        </div>
        <div class="summary-item">
          <mat-icon class="text-amber">warning</mat-icon>
          <div>
            <h3>{{ getWarningCount() }} Productos con Stock Bajo</h3>
            <span>Por debajo del stock de seguridad</span>
          </div>
        </div>
      </div>

      <!-- TABLA DE ALERTAS -->
      <div class="erp-card table-card">
        <div class="loading-state" role="status" *ngIf="isLoading">
          <mat-spinner aria-label="Procesando" diameter="35"></mat-spinner>
          <span>Calculando niveles de stock de seguridad...</span>
        </div>

        <div class="table-responsive" role="region" aria-label="Resultados, desplazamiento horizontal" tabindex="0" *ngIf="!isLoading">
          <table>
            <thead>
              <tr>
                <th scope="col">Estado</th>
                <th scope="col">SKU</th>
                <th scope="col">Producto</th>
                <th scope="col">Categoría</th>
                <th scope="col">Almacén</th>
                <th scope="col">Stock Disponible</th>
                <th scope="col">Mínimo Requerido</th>
                <th scope="col">Máximo Permitido</th>
                <th scope="col">Reposición Sugerida</th>
                <th scope="col">Acción</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let alert of alerts">
                <td>
                  <span class="badge" [ngClass]="alert.alertStatus === 'CRITICAL_OUT_OF_STOCK' ? 'badge-danger' : 'badge-warning'">
                    {{ alert.alertStatus === 'CRITICAL_OUT_OF_STOCK' ? 'AGOTADO' : 'STOCK BAJO' }}
                  </span>
                </td>
                <td><span class="sku-tag">{{ alert.productSku }}</span></td>
                <td><strong>{{ alert.productName }}</strong></td>
                <td>{{ alert.categoryName }}</td>
                <td>{{ alert.warehouseName }}</td>
                <td><strong class="text-danger">{{ alert.availableQuantity | number:'1.2-2' }}</strong></td>
                <td>{{ alert.minStockLevel | number:'1.2-2' }}</td>
                <td>{{ alert.maxStockLevel | number:'1.2-2' }}</td>
                <td>
                  <span class="badge badge-info font-bold">+{{ alert.recommendedReorderQty | number:'1.0-0' }}</span>
                </td>
                <td>
                  <a routerLink="/purchases" class="btn-action">
                    <mat-icon>shopping_cart</mat-icon>
                    <span>Reponer</span>
                  </a>
                </td>
              </tr>
              <tr *ngIf="alerts.length === 0">
                <td colspan="10" class="text-center py-4">
                  <div class="all-good">
                    <mat-icon class="text-green">verified</mat-icon>
                    <h3>¡Excelente! No hay alertas de stock pendientes.</h3>
                    <p>Todos los productos se encuentran por encima de sus umbrales de seguridad.</p>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .alerts-page { display: flex; flex-direction: column; gap: 20px; }
    .page-header { h1 { font-size: 1.5rem; font-weight: 700; } p { font-size: 0.85rem; color: var(--text-muted); } }

    .alert-summary-banner {
      display: flex;
      gap: 20px;
      flex-wrap: wrap;

      .summary-item {
        flex: 1;
        min-width: 260px;
        background: var(--bg-card);
        border: 1px solid var(--border-color);
        border-radius: 12px;
        padding: 16px 20px;
        display: flex;
        align-items: center;
        gap: 14px;
        box-shadow: var(--shadow-sm);

        mat-icon { font-size: 32px; width: 32px; height: 32px; }
        h3 { font-size: 1.1rem; font-weight: 700; margin-bottom: 2px; }
        span { font-size: 0.8rem; color: var(--text-muted); }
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

    .btn-action {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 6px 12px;
      background: var(--color-primary);
      color: white;
      border-radius: 6px;
      font-size: 0.8rem;
      font-weight: 600;
      text-decoration: none;

      mat-icon { font-size: 16px; width: 16px; height: 16px; }
      &:hover { opacity: 0.9; }
    }

    .all-good {
      padding: 40px;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;

      mat-icon { font-size: 48px; width: 48px; height: 48px; }
      h3 { font-size: 1.15rem; font-weight: 700; }
      p { font-size: 0.875rem; color: var(--text-muted); }
    }

    .text-danger { color: var(--ink-red); }
    .text-amber { color: var(--ink-gold); }
    .text-green { color: var(--ink-green); }
    .font-bold { font-weight: 700; }
  `]
})
export class AlertsComponent implements OnInit {
  private erpService = inject(ErpService);

  alerts: StockAlert[] = [];
  isLoading = true;

  ngOnInit(): void {
    this.loadAlerts();
  }

  loadAlerts(): void {
    this.isLoading = true;
    this.erpService.getStockAlerts().subscribe({
      next: (res) => {
        this.alerts = res.data;
        this.isLoading = false;
      },
      error: () => this.isLoading = false
    });
  }

  getCriticalCount(): number {
    return this.alerts.filter(a => a.alertStatus === 'CRITICAL_OUT_OF_STOCK').length;
  }

  getWarningCount(): number {
    return this.alerts.filter(a => a.alertStatus === 'WARNING_LOW_STOCK').length;
  }
}
