import { FullValueDirective } from '../../full-value.directive';
import { AuthService } from '../../core/services/auth.service';
import { ModalDirective } from '../../modal.directive';
import { ChangeDetectionStrategy } from '@angular/core';
import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, FormArray, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ErpService } from '../../core/services/erp.service';
import { NotificationService } from '../../core/services/notification.service';
import { StockTransfer, Warehouse, Product } from '../../core/models/models';

@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
  selector: 'app-transfers',
  standalone: true,
  imports: [FullValueDirective, ModalDirective, CommonModule, ReactiveFormsModule, MatIconModule, MatButtonModule, MatProgressSpinnerModule],
  template: `
    <div class="transfers-page">
      <!-- HEADER -->
      <div class="page-header">
        <div>
          <h1>Transferencias</h1>
          <p>Traslados atómicos de inventario con débitos y créditos sincronizados</p>
        </div>
        <button *ngIf="canManage" class="btn-primary" (click)="openCreateModal()">
          <mat-icon>add</mat-icon>
          <span>Nueva Transferencia</span>
        </button>
      </div>

      <!-- TABLA DE TRANSFERENCIAS -->
      <div class="erp-card table-card">
        <div class="loading-state" role="status" *ngIf="isLoading">
          <mat-spinner aria-label="Procesando" diameter="35"></mat-spinner>
          <span>Cargando transferencias registradas...</span>
        </div>

        <div class="table-responsive" role="region" aria-label="Resultados, desplazamiento horizontal" tabindex="0" *ngIf="!isLoading">
          <table>
            <thead>
              <tr>
                <th scope="col">N° Transferencia</th>
                <th scope="col">Fecha</th>
                <th scope="col">Almacén Origen</th>
                <th scope="col">Almacén Destino</th>
                <th scope="col">Estado</th>
                <th scope="col">Solicitado por</th>
                <th scope="col">Acción</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let t of transfers">
                <td><span class="mono-text font-bold">{{ t.transferNumber }}</span></td>
                <td>{{ t.transferDate | date:'dd/MM/yyyy HH:mm' }}</td>
                <td><span class="badge badge-neutral">{{ t.sourceWarehouseName }}</span></td>
                <td><span class="badge badge-info">{{ t.destinationWarehouseName }}</span></td>
                <td>
                  <span class="badge" [ngClass]="t.status === 'COMPLETED' ? 'badge-success' : 'badge-warning'">
                    {{ t.status === 'COMPLETED' ? 'COMPLETADA' : 'PENDIENTE' }}
                  </span>
                </td>
                <td>{{ t.requestedByUsername }}</td>
                <td>
                  <button *ngIf="canManage && t.status === 'PENDING'" class="btn-complete" (click)="completeTransfer(t.transferId)">
                    <mat-icon>check_circle</mat-icon>
                    <span>Ejecutar Traslado</span>
                  </button>
                  <span *ngIf="t.status === 'COMPLETED'" class="text-green text-sm">
                    <mat-icon inline>done_all</mat-icon> Finalizado
                  </span>
                </td>
              </tr>
              <tr *ngIf="transfers.length === 0">
                <td colspan="7" class="text-center py-4">No se han registrado transferencias aún.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- MODAL NUEVA TRANSFERENCIA -->
      <dialog appModal class="modal-backdrop" aria-labelledby="form-title" *ngIf="showModal" (cancel)="closeModal()">
        <div class="modal-dialog">
          <div class="modal-header">
            <h2 id="form-title">Crear Solicitud de Transferencia</h2>
            <button type="button" aria-label="Cerrar formulario" class="close-btn" (click)="closeModal()"><mat-icon>close</mat-icon></button>
          </div>

          <form [formGroup]="transferForm" (ngSubmit)="saveTransfer()">
            <div class="modal-body">
              <div class="form-row">
                <div class="form-field">
                  <label for="transfers-1">Almacén Origen *</label>
                  <select appFullValue id="transfers-1" formControlName="sourceWarehouseId" class="input-ctrl">
                    <option [ngValue]="null">Seleccione Almacén Origen</option>
                    <option *ngFor="let w of warehouses" [ngValue]="w.warehouseId">{{ w.name }}</option>
                  </select>
                </div>
                <div class="form-field">
                  <label for="transfers-2">Almacén Destino *</label>
                  <select appFullValue id="transfers-2" formControlName="destinationWarehouseId" class="input-ctrl">
                    <option [ngValue]="null">Seleccione Almacén Destino</option>
                    <option *ngFor="let w of warehouses" [ngValue]="w.warehouseId">{{ w.name }}</option>
                  </select>
                </div>
              </div>

              <!-- ITEMS DINÁMICOS -->
              <div class="items-section">
                <div class="items-header">
                  <h3>Productos a Trasladar</h3>
                  <button type="button" class="btn-add-item" (click)="addItem()">
                    <mat-icon>add</mat-icon> Agregar Línea
                  </button>
                </div>

                <div formArrayName="items" class="items-list">
                  <div *ngFor="let item of itemsArray.controls; let i = index" [formGroupName]="i" class="item-row transfer-line">
                    <div class="form-field flex-2">
                      <label for="transfers-3-{{ i }}">Producto *</label>
                      <select appFullValue id="transfers-3-{{ i }}" formControlName="productId" class="input-ctrl">
                        <option [ngValue]="null">Seleccione Producto</option>
                        <option *ngFor="let p of products" [ngValue]="p.productId">[{{ p.sku }}] {{ p.name }}</option>
                      </select>
                    </div>
                    <div class="form-field flex-1">
                      <label for="transfers-4-{{ i }}">Cantidad *</label>
                      <input id="transfers-4-{{ i }}" type="number" step="0.01" min="0.01" formControlName="quantity" class="input-ctrl" placeholder="0.00">
                    </div>
                    <button type="button" class="btn-remove" aria-label="Quitar línea {{ i + 1 }}" (click)="removeItem(i)" *ngIf="itemsArray.length > 1">
                      <mat-icon>delete</mat-icon>
                    </button>
                  </div>
                </div>
              </div>

              <div class="form-field">
                <label for="transfers-5">Notas / Justificación</label>
                <textarea id="transfers-5" formControlName="notes" rows="2" class="input-ctrl" placeholder="Motivo de la transferencia entre sedes..."></textarea>
              </div>
            </div>

            <div class="modal-footer">
              <button type="button" class="btn-cancel" (click)="closeModal()">Cancelar</button>
              <button type="submit" class="btn-primary" [disabled]="transferForm.invalid || isSaving">
                <mat-spinner aria-label="Procesando" diameter="18" *ngIf="isSaving"></mat-spinner>
                <span *ngIf="!isSaving">Registrar Transferencia</span>
              </button>
            </div>
          </form>
        </div>
      </dialog>
    </div>
  `,
  styles: [`
    .transfers-page { display: flex; flex-direction: column; gap: 20px; }
    .page-header { display: flex; justify-content: space-between; align-items: center; h1 { font-size: 1.5rem; font-weight: 700; } p { font-size: 0.85rem; color: var(--text-muted); } }

    .btn-complete {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 6px 12px;
      background: #00695e;
      color: white;
      border: none;
      border-radius: 6px;
      font-size: 0.8rem;
      font-weight: 600;
      cursor: pointer;
      &:hover { opacity: 0.9; }
    }

    .modal-backdrop {
      position: fixed; top: 0; left: 0; width: 100%; height: 100%;
      background: rgba(0, 0, 0, 0.55);
      display: flex; align-items: center; justify-content: center;
      z-index: 1000;
    }

    .modal-dialog {
      background: var(--bg-card);
      border: 1px solid var(--border-color);
      border-radius: 16px;
      width: 100%; max-width: 650px; max-height: 90vh;
      overflow-y: auto;
    }

    .modal-header {
      display: flex; justify-content: space-between; align-items: center;
      padding: 20px 24px; border-bottom: 1px solid var(--border-color);
      h2 { font-size: 1.25rem; font-weight: 700; }
      .close-btn { background: none; border: none; color: var(--text-muted); cursor: pointer; }
    }

    .modal-body { padding: 24px; display: flex; flex-direction: column; gap: 16px; }
    .form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }

    .items-section {
      border: 1px solid var(--border-color);
      border-radius: 8px; padding: 16px; background: rgba(0,0,0,0.01);
      .items-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; h3 { font-size: 0.95rem; font-weight: 600; } }
      .btn-add-item { min-height: 42px; background: transparent; border: 1px dashed var(--accent); color: var(--accent); padding: 4px 10px; border-radius: 6px; font-size: 0.75rem; cursor: pointer; display: flex; align-items: center; gap: 4px; }
      .item-row { display: grid; gap: 12px; align-items: flex-end; margin-bottom: 10px; }
      .btn-remove { background: none; border: none; color: var(--ink-red); cursor: pointer; padding-bottom: 8px; }
    }

    .form-field {
      display: flex; flex-direction: column; gap: 6px;
      label { font-size: 0.8rem; font-weight: 600; color: var(--text-main); }
      .input-ctrl { padding: 10px 12px; border-radius: 8px; border: 1px solid var(--border-color); background: var(--bg-app); color: var(--text-main); font-size: 0.875rem; }
    }

    .modal-footer {
      display: flex; justify-content: flex-end; gap: 12px;
      padding: 16px 24px; border-top: 1px solid var(--border-color);
      .btn-cancel { background: transparent; border: 1px solid var(--border-color); color: var(--text-main); padding: 10px 18px; border-radius: 8px; cursor: pointer; }
    }

    .mono-text { font-family: monospace; font-size: 0.8rem; }
    .font-bold { font-weight: 700; }
    .text-green { color: var(--ink-green); }
    .text-sm { font-size: 0.85rem; }
    .text-center { text-align: center; }
    .py-4 { padding: 16px; }
  `]
})
export class TransfersComponent implements OnInit {
  private auth = inject(AuthService);
  get canManage() { return this.auth.hasRole("ROLE_ADMIN") || this.auth.hasRole("ROLE_MANAGER"); }
  private erpService = inject(ErpService);
  private fb = inject(FormBuilder);
  private notify = inject(NotificationService);

  transfers: StockTransfer[] = [];
  warehouses: Warehouse[] = [];
  products: Product[] = [];
  isLoading = true;
  showModal = false;
  isSaving = false;

  transferForm: FormGroup = this.fb.group({
    sourceWarehouseId: [null, [Validators.required]],
    destinationWarehouseId: [null, [Validators.required]],
    notes: [''],
    items: this.fb.array([])
  });

  get itemsArray(): FormArray {
    return this.transferForm.get('items') as FormArray;
  }

  ngOnInit(): void {
    this.erpService.getWarehouses().subscribe({ next: res => this.warehouses = res.data });
    this.erpService.getProducts({ size: 100 }).subscribe({ next: res => this.products = res.data.content });
    this.loadTransfers();
  }

  loadTransfers(): void {
    this.isLoading = true;
    this.erpService.getStockTransfers().subscribe({
      next: (res) => {
        this.transfers = res.data.content;
        this.isLoading = false;
      },
      error: () => this.isLoading = false
    });
  }

  openCreateModal(): void {
    this.transferForm.reset();
    this.itemsArray.clear();
    this.addItem();
    this.showModal = true;
  }

  closeModal(): void {
    this.showModal = false;
  }

  addItem(): void {
    this.itemsArray.push(this.fb.group({
      productId: [null, [Validators.required]],
      quantity: [null, [Validators.required, Validators.min(0.0001)]]
    }));
  }

  removeItem(index: number): void {
    this.itemsArray.removeAt(index);
  }

  saveTransfer(): void {
    if (this.isSaving || this.transferForm.invalid || !this.itemsArray.length) return;
    const {sourceWarehouseId, destinationWarehouseId} = this.transferForm.value;
    if (sourceWarehouseId === destinationWarehouseId) {
      this.notify.error('Selecciona un almacén de destino distinto del origen.');
      return;
    }

    this.isSaving = true;
    this.erpService.createStockTransfer(this.transferForm.value).subscribe({
      next: (res) => {
        this.isSaving = false;
        this.notify.success(`Transferencia ${res.data.transferNumber} registrada en estado PENDIENTE.`);
        this.closeModal();
        this.loadTransfers();
      },
      error: () => this.isSaving = false
    });
  }

  completeTransfer(transferId: number): void {
    this.erpService.completeStockTransfer(transferId).subscribe({
      next: (res) => {
        this.notify.success(`Transferencia completada. Se ejecutó el débito en origen y crédito en destino.`);
        this.loadTransfers();
      }
    });
  }
}
