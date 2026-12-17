import { FullValueDirective } from '../../full-value.directive';
import { ChangeDetectionStrategy } from '@angular/core';
import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ErpService } from '../../core/services/erp.service';
import { NotificationService } from '../../core/services/notification.service';
import { Product, Warehouse, InventoryBalance, InventoryMovement, MovementType } from '../../core/models/models';

@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
  selector: 'app-movements',
  standalone: true,
  imports: [FullValueDirective, CommonModule, ReactiveFormsModule, MatIconModule, MatButtonModule, MatProgressSpinnerModule],
  template: `
    <div class="movements-page">
      <!-- HEADER -->
      <div class="page-header">
        <div>
          <h1>Movimientos de inventario</h1>
          <p>Registra entradas, salidas y ajustes de inventario</p>
        </div>
      </div>

      <div class="content-grid">
        <!-- FORMULARIO DE REGISTRO DE MOVIMIENTO -->
        <div class="erp-card form-card">
          <div class="card-header">
            <mat-icon class="text-blue">swap_vertical_circle</mat-icon>
            <h2>Registrar Operación de Inventario</h2>
          </div>

          <form [formGroup]="movementForm" (ngSubmit)="submitMovement()">
            <!-- SELECCIÓN ALMACÉN Y PRODUCTO -->
            <div class="form-row">
              <div class="form-field">
                <label for="movements-1">Almacén *</label>
                <select appFullValue id="movements-1" formControlName="warehouseId" class="input-ctrl" (change)="checkBalance()">
                  <option [ngValue]="null">Seleccione Almacén</option>
                  <option *ngFor="let w of warehouses" [ngValue]="w.warehouseId">{{ w.name }} ({{ w.code }})</option>
                </select>
              </div>

              <div class="form-field">
                <label for="movements-2">Producto *</label>
                <select appFullValue id="movements-2" formControlName="productId" class="input-ctrl" (change)="checkBalance()">
                  <option [ngValue]="null">Seleccione Producto</option>
                  <option *ngFor="let p of products" [ngValue]="p.productId">[{{ p.sku }}] {{ p.name }}</option>
                </select>
              </div>
            </div>

            <!-- PANEL DE SALDO ACTUAL EN ALMACÉN -->
            <div class="balance-indicator" *ngIf="currentBalance">
              <div class="indicator-item">
                <span class="label">Stock Actual:</span>
                <span class="val">{{ currentBalance.currentQuantity | number:'1.2-2' }} {{ currentBalance.unitOfMeasure }}</span>
              </div>
              <div class="indicator-item">
                <span class="label">Reservado:</span>
                <span class="val text-amber">{{ currentBalance.reservedQuantity | number:'1.2-2' }}</span>
              </div>
              <div class="indicator-item">
                <span class="label">Disponible:</span>
                <span class="val text-green font-bold">{{ currentBalance.availableQuantity | number:'1.2-2' }}</span>
              </div>
              <div class="indicator-item">
                <span class="label">Costo Promedio:</span>
                <span class="val">S/ {{ currentBalance.averageUnitCost | number:'1.2-2' }}</span>
              </div>
            </div>

            <!-- TIPO DE MOVIMIENTO Y CANTIDAD -->
            <div class="form-row">
              <div class="form-field">
                <label for="movements-3">Tipo de Operación *</label>
                <select appFullValue id="movements-3" formControlName="movementType" class="input-ctrl">
                  <option value="IN_PURCHASE">ENTRADA — Compra de Mercadería</option>
                  <option value="OUT_SALE">SALIDA — Despacho / Venta</option>
                  <option value="ADJUST_IN">AJUSTE (+) — Corrección Positiva</option>
                  <option value="ADJUST_OUT">AJUSTE (-) — Merma / Corrección Negativa</option>
                </select>
              </div>

              <div class="form-field">
                <label for="movements-4">Cantidad a Mover *</label>
                <input id="movements-4" type="number" step="0.0001" min="0.0001" formControlName="quantity" class="input-ctrl" placeholder="Ej: 15.00">
              </div>
            </div>

            <!-- COSTO Y REFERENCIA -->
            <div class="form-row">
              <div class="form-field">
                <label for="movements-5">Costo Unitario (S/ - Opcional)</label>
                <input id="movements-5" type="number" step="0.01" formControlName="unitCost" class="input-ctrl" placeholder="Vacío usa el costo promedio">
              </div>

              <div class="form-field">
                <label for="movements-6">Documento de Referencia</label>
                <input id="movements-6" type="text" formControlName="referenceId" class="input-ctrl" placeholder="Ej. FACT-00124">
              </div>
            </div>

            <div class="form-field">
              <label for="movements-7">Observaciones / Motivo</label>
              <textarea id="movements-7" formControlName="notes" rows="2" class="input-ctrl" placeholder="Detalle justificativo de la operación..."></textarea>
            </div>

            <button type="submit" class="btn-primary w-full mt-2" [disabled]="movementForm.invalid || isSubmitting">
              <mat-spinner aria-label="Procesando" diameter="20" *ngIf="isSubmitting"></mat-spinner>
              <span *ngIf="!isSubmitting">Registrar movimiento</span>
            </button>
          </form>
        </div>

        <!-- HISTORIAL RECIENTE DE OPERACIONES -->
        <div class="erp-card history-card">
          <div class="card-header">
            <mat-icon class="text-green">history</mat-icon>
            <h2>Operaciones Recientes en Kardex</h2>
          </div>

          <div class="table-responsive" role="region" aria-label="Resultados, desplazamiento horizontal" tabindex="0">
            <table>
              <thead>
                <tr>
                  <th scope="col">N° Movimiento</th>
                  <th scope="col">Tipo</th>
                  <th scope="col">Producto</th>
                  <th scope="col">Cantidad</th>
                  <th scope="col">Saldo Resultante</th>
                  <th scope="col">Operador</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let m of recentMovements">
                  <td><span class="mono-text">{{ m.movementNumber }}</span></td>
                  <td>
                    <span class="badge" [ngClass]="getMovementClass(m.movementType)">
                      {{ m.movementType }}
                    </span>
                  </td>
                  <td>{{ m.productName }}</td>
                  <td><strong>{{ m.quantity | number:'1.2-2' }}</strong></td>
                  <td>{{ m.newBalance | number:'1.2-2' }}</td>
                  <td>{{ m.operatorUsername }}</td>
                </tr>
                <tr *ngIf="recentMovements.length === 0">
                  <td colspan="6" class="text-center py-4">No hay movimientos registrados.</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .movements-page {
      display: flex;
      flex-direction: column;
      gap: 20px;
    }

    .page-header {
      h1 { font-size: 1.5rem; font-weight: 700; }
      p { font-size: 0.85rem; color: var(--text-muted); }
    }

    .content-grid {
      display: grid;
      grid-template-columns: 1fr;
      gap: 24px;

      @media (min-width: 1280px) {
        grid-template-columns: minmax(390px, 40%) minmax(0, 1fr);
      }
    }

    .card-header {
      display: flex;
      align-items: center;
      gap: 10px;
      margin-bottom: 20px;

      h2 { font-size: 1.15rem; font-weight: 700; }
      mat-icon { font-size: 24px; }
    }

    .form-row {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 17rem), 1fr));
      gap: 16px;
      margin-bottom: 14px;
    }

    .form-field {
      display: flex;
      flex-direction: column;
      gap: 6px;
      margin-bottom: 14px;

      label {
        font-size: 0.8rem;
        font-weight: 600;
        color: var(--text-main);
      }

      .input-ctrl {
        padding: 10px 12px;
        border-radius: 8px;
        border: 1px solid var(--border-color);
        background: var(--bg-app);
        color: var(--text-main);
        font-size: 0.875rem;

        &:focus {
          outline: none;
          border-color: var(--accent);
        }
      }
    }

    .balance-indicator {
      background: rgba(37, 99, 235, 0.06);
      border: 1px solid rgba(37, 99, 235, 0.2);
      border-radius: 10px;
      padding: 12px 16px;
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 8px;
      margin-bottom: 16px;

      .indicator-item {
        display: flex;
        flex-direction: column;

        .label { font-size: 0.7rem; color: var(--text-muted); }
        .val { font-size: 0.95rem; font-weight: 600; }
      }
    }

    .w-full { width: 100%; }
    .mt-2 { margin-top: 8px; }
    .mono-text { font-family: monospace; font-size: 0.8rem; }
    .text-center { text-align: center; }
    .py-4 { padding: 16px; }
    .font-bold { font-weight: 700; }
    .text-green { color: var(--ink-green); }
    .text-amber { color: var(--ink-gold); }
    .text-blue { color: var(--ink-blue); }
  `]
})
export class MovementsComponent implements OnInit {
  private erpService = inject(ErpService);
  private fb = inject(FormBuilder);
  private notify = inject(NotificationService);

  warehouses: Warehouse[] = [];
  products: Product[] = [];
  recentMovements: InventoryMovement[] = [];
  currentBalance: InventoryBalance | null = null;
  isSubmitting = false;

  movementForm: FormGroup = this.fb.group({
    warehouseId: [null, [Validators.required]],
    productId: [null, [Validators.required]],
    movementType: ['IN_PURCHASE', [Validators.required]],
    quantity: [null, [Validators.required, Validators.min(0.0001)]],
    unitCost: [null],
    referenceId: [''],
    notes: ['']
  });

  ngOnInit(): void {
    this.loadWarehouses();
    this.loadProducts();
    this.loadRecentMovements();
  }

  loadWarehouses(): void {
    this.erpService.getWarehouses().subscribe({
      next: (res) => this.warehouses = res.data
    });
  }

  loadProducts(): void {
    this.erpService.getProducts({ size: 100 }).subscribe({
      next: (res) => this.products = res.data.content
    });
  }

  loadRecentMovements(): void {
    this.erpService.getKardex({ size: 10 }).subscribe({
      next: (res) => {
        // Map Kardex items to view
        this.recentMovements = res.data.content as any;
      }
    });
  }

  checkBalance(): void {
    const whId = this.movementForm.get('warehouseId')?.value;
    const prdId = this.movementForm.get('productId')?.value;

    if (whId && prdId) {
      this.erpService.getInventoryBalances(whId, prdId).subscribe({
        next: (res) => {
          if (res.data.content.length > 0) {
            this.currentBalance = res.data.content[0];
          } else {
            this.currentBalance = null;
          }
        }
      });
    } else {
      this.currentBalance = null;
    }
  }

  submitMovement(): void {
    if (this.movementForm.invalid) return;

    this.isSubmitting = true;
    const formVal = this.movementForm.value;

    this.erpService.processMovement({
      warehouseId: formVal.warehouseId,
      productId: formVal.productId,
      movementType: formVal.movementType,
      quantity: formVal.quantity,
      unitCost: formVal.unitCost || undefined,
      referenceType: 'MANUAL_ENTRY',
      referenceId: formVal.referenceId || undefined,
      notes: formVal.notes || undefined
    }).subscribe({
      next: (res) => {
        this.isSubmitting = false;
        this.notify.success(`Movimiento ${res.data.movementNumber} procesado exitosamente en Oracle.`);
        this.movementForm.get('quantity')?.reset();
        this.movementForm.get('notes')?.reset();
        this.checkBalance();
        this.loadRecentMovements();
      },
      error: () => {
        this.isSubmitting = false;
      }
    });
  }

  getMovementClass(type: string): string {
    if (type?.startsWith('IN_') || type === 'TRANSFER_IN') return 'badge-success';
    if (type?.startsWith('OUT_') || type === 'TRANSFER_OUT') return 'badge-danger';
    return 'badge-warning';
  }
}
