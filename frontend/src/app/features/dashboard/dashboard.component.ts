import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatTableModule } from '@angular/material/table';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ErpService } from '../../core/services/erp.service';
import { DashboardSummary } from '../../core/models/models';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule, MatIconModule, MatButtonModule, MatTableModule, MatProgressSpinnerModule],
  template: `
    <div class="dashboard-page">
      <!-- HEADER DASHBOARD -->
      <div class="dashboard-header">
        <div>
          <h1>Panel de Control de Inventarios</h1>
          <p>Visión general en tiempo real sobre Oracle Database (FREEPDB1)</p>
        </div>
        <div class="header-actions">
          <a routerLink="/movements" class="btn-primary">
            <mat-icon>add_shopping_cart</mat-icon>
            <span>Nuevo Movimiento</span>
          </a>
          <a routerLink="/purchases" class="btn-secondary">
            <mat-icon>shopping_bag</mat-icon>
            <span>Nueva Compra</span>
          </a>
        </div>
      </div>

      <!-- SPINNER CARGANDO -->
      <div class="loading-state" *ngIf="isLoading">
        <mat-spinner diameter="40"></mat-spinner>
        <span>Sincronizando métricas con Oracle Database...</span>
      </div>

      <div *ngIf="!isLoading && summary">
        <!-- GRID DE TARJETAS KPI -->
        <div class="kpi-grid">
          <div class="kpi-card">
            <div class="kpi-icon icon-blue">
              <mat-icon>inventory_2</mat-icon>
            </div>
            <div class="kpi-data">
              <span class="kpi-label">Productos en Catálogo</span>
              <span class="kpi-value">{{ summary.totalProducts }}</span>
              <span class="kpi-hint">SKUs registrados</span>
            </div>
          </div>

          <div class="kpi-card">
            <div class="kpi-icon icon-green">
              <mat-icon>paid</mat-icon>
            </div>
            <div class="kpi-data">
              <span class="kpi-label">Valorización Total</span>
              <span class="kpi-value">S/ {{ summary.totalInventoryValue | number:'1.2-2' }}</span>
              <span class="kpi-hint">Costo promedio ponderado</span>
            </div>
          </div>

          <div class="kpi-card">
            <div class="kpi-icon icon-amber">
              <mat-icon>warning</mat-icon>
            </div>
            <div class="kpi-data">
              <span class="kpi-label">Alertas de Stock</span>
              <span class="kpi-value text-amber">{{ summary.lowStockAlertsCount }}</span>
              <span class="kpi-hint">Menor al stock mínimo</span>
            </div>
          </div>

          <div class="kpi-card">
            <div class="kpi-icon icon-purple">
              <mat-icon>warehouse</mat-icon>
            </div>
            <div class="kpi-data">
              <span class="kpi-label">Almacenes Operativos</span>
              <span class="kpi-value">{{ summary.totalWarehouses }}</span>
              <span class="kpi-hint">Sedes activas</span>
            </div>
          </div>

          <div class="kpi-card">
            <div class="kpi-icon icon-cyan">
              <mat-icon>pending_actions</mat-icon>
            </div>
            <div class="kpi-data">
              <span class="kpi-label">Compras Pendientes</span>
              <span class="kpi-value">{{ summary.pendingPurchaseOrders }}</span>
              <span class="kpi-hint">Por recibir / autorizar</span>
            </div>
          </div>

          <div class="kpi-card">
            <div class="kpi-icon icon-indigo">
              <mat-icon>history</mat-icon>
            </div>
            <div class="kpi-data">
              <span class="kpi-label">Movimientos Hoy</span>
              <span class="kpi-value">{{ summary.movementsTodayCount }}</span>
              <span class="kpi-hint">Operaciones en Kardex</span>
            </div>
          </div>
        </div>

        <!-- SECCIÓN TABLAS: ALERTAS Y MOVIMIENTOS RECIENTES -->
        <div class="dashboard-tables-grid">
          <!-- TABLA: ALERTAS CRÍTICAS DE STOCK -->
          <div class="erp-card table-panel">
            <div class="panel-header">
              <div class="panel-title">
                <mat-icon class="text-amber">notification_important</mat-icon>
                <h3>Alertas de Stock Crítico</h3>
              </div>
              <a routerLink="/alerts" class="link-more">Ver todas</a>
            </div>

            <div class="table-responsive" *ngIf="summary.topAlerts.length > 0; else noAlerts">
              <table>
                <thead>
                  <tr>
                    <th>SKU</th>
                    <th>Producto</th>
                    <th>Almacén</th>
                    <th>Disponible</th>
                    <th>Mínimo</th>
                    <th>Estado</th>
                    <th>Sugerido</th>
                  </tr>
                </thead>
                <tbody>
                  <tr *ngFor="let alert of summary.topAlerts">
                    <td><strong>{{ alert.productSku }}</strong></td>
                    <td>{{ alert.productName }}</td>
                    <td>{{ alert.warehouseName }}</td>
                    <td><span class="text-danger font-bold">{{ alert.availableQuantity | number:'1.2-2' }}</span></td>
                    <td>{{ alert.minStockLevel | number:'1.2-2' }}</td>
                    <td>
                      <span class="badge" [ngClass]="alert.alertStatus === 'CRITICAL_OUT_OF_STOCK' ? 'badge-danger' : 'badge-warning'">
                        {{ alert.alertStatus === 'CRITICAL_OUT_OF_STOCK' ? 'AGOTADO' : 'BAJO' }}
                      </span>
                    </td>
                    <td><span class="badge badge-info">+{{ alert.recommendedReorderQty }}</span></td>
                  </tr>
                </tbody>
              </table>
            </div>
            <ng-template #noAlerts>
              <div class="empty-state">
                <mat-icon class="text-green">check_circle</mat-icon>
                <p>Todos los productos cuentan con niveles de stock saludables.</p>
              </div>
            </ng-template>
          </div>

          <!-- TABLA: ÚLTIMOS MOVIMIENTOS KARDEX -->
          <div class="erp-card table-panel">
            <div class="panel-header">
              <div class="panel-title">
                <mat-icon class="text-blue">receipt_long</mat-icon>
                <h3>Últimos Movimientos de Kardex</h3>
              </div>
              <a routerLink="/kardex" class="link-more">Ver Kardex completo</a>
            </div>

            <div class="table-responsive" *ngIf="summary.recentMovements.length > 0; else noMovs">
              <table>
                <thead>
                  <tr>
                    <th>Correlativo</th>
                    <th>Tipo</th>
                    <th>Producto</th>
                    <th>Almacén</th>
                    <th>Cantidad</th>
                    <th>Nuevo Saldo</th>
                  </tr>
                </thead>
                <tbody>
                  <tr *ngFor="let m of summary.recentMovements">
                    <td><span class="mono-text">{{ m.movementNumber }}</span></td>
                    <td>
                      <span class="badge" [ngClass]="getMovementClass(m.movementType)">
                        {{ getMovementLabel(m.movementType) }}
                      </span>
                    </td>
                    <td>{{ m.productName }}</td>
                    <td>{{ m.warehouseName }}</td>
                    <td><strong>{{ m.quantity | number:'1.2-2' }}</strong></td>
                    <td>{{ m.newBalance | number:'1.2-2' }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <ng-template #noMovs>
              <div class="empty-state">
                <mat-icon>info</mat-icon>
                <p>No hay movimientos registrados recientemente.</p>
              </div>
            </ng-template>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .dashboard-page {
      display: flex;
      flex-direction: column;
      gap: 24px;
    }

    .dashboard-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 16px;

      h1 {
        font-size: 1.5rem;
        font-weight: 700;
        margin-bottom: 4px;
      }
      p {
        font-size: 0.85rem;
        color: var(--text-muted);
      }

      .header-actions {
        display: flex;
        gap: 12px;
      }

      .btn-secondary {
        background: var(--bg-card);
        color: var(--text-main);
        border: 1px solid var(--border-color);
        padding: 10px 18px;
        border-radius: 8px;
        font-weight: 600;
        text-decoration: none;
        display: inline-flex;
        align-items: center;
        gap: 8px;
        font-size: 0.875rem;

        &:hover {
          background: var(--table-hover);
        }
      }
    }

    .loading-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 12px;
      padding: 60px;
      color: var(--text-muted);
    }

    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: 18px;
    }

    .kpi-card {
      background: var(--bg-card);
      border: 1px solid var(--border-color);
      border-radius: 12px;
      padding: 20px;
      display: flex;
      align-items: center;
      gap: 16px;
      box-shadow: var(--shadow-sm);

      .kpi-icon {
        width: 48px;
        height: 48px;
        border-radius: 12px;
        display: flex;
        align-items: center;
        justify-content: center;

        mat-icon {
          font-size: 24px;
          width: 24px;
          height: 24px;
        }

        &.icon-blue { background: rgba(37, 99, 235, 0.12); color: #2563eb; }
        &.icon-green { background: rgba(16, 185, 129, 0.12); color: #10b981; }
        &.icon-amber { background: rgba(245, 158, 11, 0.12); color: #f59e0b; }
        &.icon-purple { background: rgba(147, 51, 234, 0.12); color: #9333ea; }
        &.icon-cyan { background: rgba(6, 182, 212, 0.12); color: #06b6d4; }
        &.icon-indigo { background: rgba(79, 70, 229, 0.12); color: #4f46e5; }
      }

      .kpi-data {
        display: flex;
        flex-direction: column;

        .kpi-label {
          font-size: 0.75rem;
          color: var(--text-muted);
          font-weight: 500;
        }

        .kpi-value {
          font-size: 1.45rem;
          font-weight: 700;
          color: var(--text-main);
          margin: 2px 0;
        }

        .kpi-hint {
          font-size: 0.7rem;
          color: var(--text-muted);
        }
      }
    }

    .dashboard-tables-grid {
      display: grid;
      grid-template-columns: 1fr;
      gap: 24px;

      @media (min-width: 1024px) {
        grid-template-columns: 1fr 1fr;
      }
    }

    .table-panel {
      padding: 20px;

      .panel-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 16px;

        .panel-title {
          display: flex;
          align-items: center;
          gap: 8px;

          h3 {
            font-size: 1.05rem;
            font-weight: 600;
          }
        }

        .link-more {
          font-size: 0.8rem;
          color: var(--color-primary);
          text-decoration: none;
          font-weight: 600;

          &:hover {
            text-decoration: underline;
          }
        }
      }
    }

    .empty-state {
      text-align: center;
      padding: 30px;
      color: var(--text-muted);
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
    }

    .mono-text {
      font-family: monospace;
      font-size: 0.8rem;
    }

    .font-bold { font-weight: 700; }
    .text-danger { color: #ef4444; }
    .text-green { color: #10b981; }
    .text-amber { color: #f59e0b; }
    .text-blue { color: #2563eb; }
  `]
})
export class DashboardComponent implements OnInit {
  private erpService = inject(ErpService);

  summary: DashboardSummary | null = null;
  isLoading = true;

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    this.isLoading = true;
    this.erpService.getDashboardSummary().subscribe({
      next: (res) => {
        this.summary = res.data;
        this.isLoading = false;
      },
      error: () => {
        this.isLoading = false;
      }
    });
  }

  getMovementClass(type: string): string {
    if (type.startsWith('IN_') || type === 'TRANSFER_IN') return 'badge-success';
    if (type.startsWith('OUT_') || type === 'TRANSFER_OUT') return 'badge-danger';
    return 'badge-warning';
  }

  getMovementLabel(type: string): string {
    switch (type) {
      case 'IN_PURCHASE': return 'COMPRA';
      case 'OUT_SALE': return 'VENTA';
      case 'TRANSFER_IN': return 'TRANSF. ENTRADA';
      case 'TRANSFER_OUT': return 'TRANSF. SALIDA';
      case 'ADJUST_IN': return 'AJUSTE (+)';
      case 'ADJUST_OUT': return 'AJUSTE (-)';
      default: return type;
    }
  }
}
