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
import { PurchaseOrder, Supplier, Warehouse, Product, OrderStatus } from '../../core/models/models';

@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
  selector: 'app-purchases',
  standalone: true,
  imports: [FullValueDirective, ModalDirective, CommonModule, ReactiveFormsModule, MatIconModule, MatButtonModule, MatProgressSpinnerModule],
  template: `
    <div class="purchases-page">
      <!-- HEADER -->
      <div class="page-header">
        <div>
          <h1>Órdenes de compra</h1>
          <p>Gestión del abastecimiento, autorización y entrada valorizada a inventario</p>
        </div>
        <button *ngIf="canManage" class="btn-primary" (click)="openCreateModal()">
          <mat-icon>add_shopping_cart</mat-icon>
          <span>Nueva Orden de Compra</span>
        </button>
      </div>

      <!-- TABLA DE ÓRDENES DE COMPRA -->
      <div class="erp-card table-card">
        <div class="loading-state" role="status" *ngIf="isLoading">
          <mat-spinner aria-label="Procesando" diameter="35"></mat-spinner>
          <span>Cargando órdenes de compra...</span>
        </div>

        <div class="table-responsive" role="region" aria-label="Resultados, desplazamiento horizontal" tabindex="0" *ngIf="!isLoading">
          <table>
            <thead>
              <tr>
                <th scope="col">N° Orden</th>
                <th scope="col">Fecha</th>
                <th scope="col">Proveedor</th>
                <th scope="col">Almacén Destino</th>
                <th scope="col">Subtotal</th>
                <th scope="col">Total (Inc. IGV)</th>
                <th scope="col">Estado</th>
                <th scope="col">Acciones</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let po of purchaseOrders">
                <td><span class="mono-text font-bold">{{ po.poNumber }}</span></td>
                <td>{{ po.orderDate | date:'dd/MM/yyyy' }}</td>
                <td><strong>{{ po.supplierName }}</strong></td>
                <td>{{ po.targetWarehouseName }}</td>
                <td>S/ {{ po.subtotal | number:'1.2-2' }}</td>
                <td><strong class="text-green">S/ {{ po.totalAmount | number:'1.2-2' }}</strong></td>
                <td>
                  <span class="badge" [ngClass]="getStatusBadge(po.status)">
                    {{ getStatusLabel(po.status) }}
                  </span>
                </td>
                <td class="action-cell">
                  <!-- Botón Aprobar si está PENDING -->
                  <button *ngIf="canManage && po.status === 'PENDING'" class="btn-approve" (click)="approvePo(po.poId)">
                    <mat-icon>thumb_up</mat-icon> Aprobar
                  </button>

                  <!-- Botón Recibir si está APPROVED o PARTIALLY_RECEIVED -->
                  <button *ngIf="po.status === 'APPROVED' || po.status === 'PARTIALLY_RECEIVED'" class="btn-receive" (click)="openReceiveModal(po)">
                    <mat-icon>inventory</mat-icon> Recibir Mercancía
                  </button>

                  <!-- Finalizada -->
                  <span *ngIf="po.status === 'RECEIVED'" class="text-green text-sm">
                    <mat-icon inline>verified</mat-icon> Ingresada
                  </span>
                </td>
              </tr>
              <tr *ngIf="purchaseOrders.length === 0">
                <td colspan="8" class="text-center py-4">No hay órdenes de compra registradas.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- MODAL CREACIÓN ORDEN DE COMPRA -->
      <dialog appModal class="modal-backdrop" aria-labelledby="form-title" *ngIf="showModal" (cancel)="closeModal()">
        <div class="modal-dialog">
          <div class="modal-header">
            <h2 id="form-title">Crear Nueva Orden de Compra</h2>
            <button type="button" aria-label="Cerrar formulario" class="close-btn" (click)="closeModal()"><mat-icon>close</mat-icon></button>
          </div>

          <form [formGroup]="poForm" (ngSubmit)="savePo()">
            <div class="modal-body">
              <div class="form-row">
                <div class="form-field">
                  <label for="purchases-1">Proveedor *</label>
                  <select appFullValue id="purchases-1" formControlName="supplierId" class="input-ctrl">
                    <option [ngValue]="null">Seleccione Proveedor</option>
                    <option *ngFor="let s of suppliers" [ngValue]="s.supplierId">{{ s.companyName }} (RUC: {{ s.taxId }})</option>
                  </select>
                </div>

                <div class="form-field">
                  <label for="purchases-2">Almacén Destino *</label>
                  <select appFullValue id="purchases-2" formControlName="targetWarehouseId" class="input-ctrl">
                    <option [ngValue]="null">Seleccione Almacén</option>
                    <option *ngFor="let w of warehouses" [ngValue]="w.warehouseId">{{ w.name }}</option>
                  </select>
                </div>
              </div>

              <!-- LÍNEAS DE COMPRA -->
              <div class="items-section">
                <div class="items-header">
                  <h3>Líneas de Productos Requeridos</h3>
                  <button type="button" class="btn-add-item" (click)="addItem()">
                    <mat-icon>add</mat-icon> Agregar Producto
                  </button>
                </div>

                <div formArrayName="items" class="items-list">
                  <div *ngFor="let item of itemsArray.controls; let i = index" [formGroupName]="i" class="item-row">
                    <div class="form-field flex-2">
                      <label for="purchases-3-{{ i }}">Producto *</label>
                      <select appFullValue id="purchases-3-{{ i }}" formControlName="productId" class="input-ctrl" (change)="onProductSelected(i)">
                        <option [ngValue]="null">Seleccione Producto</option>
                        <option *ngFor="let p of products" [ngValue]="p.productId">[{{ p.sku }}] {{ p.name }}</option>
                      </select>
                    </div>
                    <div class="form-field flex-1">
                      <label for="purchases-4-{{ i }}">Cantidad *</label>
                      <input id="purchases-4-{{ i }}" type="number" step="1" min="1" formControlName="quantity" class="input-ctrl" placeholder="0">
                    </div>
                    <div class="form-field flex-1">
                      <label for="purchases-5-{{ i }}">Precio Unit (S/) *</label>
                      <input id="purchases-5-{{ i }}" type="number" step="0.01" min="0" formControlName="unitPrice" class="input-ctrl" placeholder="0.00">
                    </div>
                    <button type="button" class="btn-remove" aria-label="Quitar línea {{ i + 1 }}" (click)="removeItem(i)" *ngIf="itemsArray.length > 1">
                      <mat-icon>delete</mat-icon>
                    </button>
                  </div>
                </div>
              </div>

              <div class="form-field">
                <label for="purchases-6">Notas de la Orden</label>
                <textarea id="purchases-6" formControlName="notes" rows="2" class="input-ctrl" placeholder="Instrucciones de entrega, condiciones comerciales..."></textarea>
              </div>
            </div>

            <div class="modal-footer">
              <button type="button" class="btn-cancel" (click)="closeModal()">Cancelar</button>
              <button type="submit" class="btn-primary" [disabled]="poForm.invalid || isSaving">
                <mat-spinner aria-label="Procesando" diameter="18" *ngIf="isSaving"></mat-spinner>
                <span *ngIf="!isSaving">Guardar Orden</span>
              </button>
            </div>
          </form>
        </div>
      </dialog>

      <!-- MODAL RECEPCIÓN DE MERCANCÍA -->
      <dialog appModal class="modal-backdrop" aria-labelledby="receipt-title" *ngIf="showReceiveModal && selectedPo" (cancel)="closeReceiveModal()">
        <div class="modal-dialog">
          <div class="modal-header">
            <h2 id="receipt-title">Recepción de Mercancía — OC #{{ selectedPo.poNumber }}</h2>
            <button type="button" aria-label="Cerrar formulario" class="close-btn" (click)="closeReceiveModal()"><mat-icon>close</mat-icon></button>
          </div>

          <form [formGroup]="receiveForm" (ngSubmit)="submitReceive()">
            <div class="modal-body">
              <p class="receive-hint">
                Ingrese las cantidades efectivamente verificadas en el almacén de destino (<strong>{{ selectedPo.targetWarehouseName }}</strong>).
                Al confirmar, se incrementará el stock y se recalculará el costo promedio en Oracle Database.
              </p>

              <div formArrayName="items" class="items-list">
                <div *ngFor="let item of receiveItemsArray.controls; let i = index" [formGroupName]="i" class="receive-row">
                  <div class="prod-desc">
                    <strong>{{ selectedPo.items[i]?.productName }}</strong>
                    <span class="mono-text">SKU: {{ selectedPo.items[i]?.productSku }}</span>
                    <span class="text-muted">Ordenado: {{ selectedPo.items[i]?.quantityOrdered }} | Recibido previo: {{ selectedPo.items[i]?.quantityReceived }}</span>
                  </div>
                  <div class="form-field qty-field">
                    <label for="purchases-7-{{ i }}">A Recibir Ahora *</label>
                    <input id="purchases-7-{{ i }}" type="number" step="0.0001" min="0" formControlName="quantityReceived" class="input-ctrl">
                  </div>
                </div>
              </div>

              <div class="form-field mt-2">
                <label for="purchases-8">Notas de Recepción / Guía de Remisión Proveedor</label>
                <input id="purchases-8" type="text" formControlName="notes" class="input-ctrl" placeholder="Ej: Recibido conforme con Guía T001-00045">
              </div>
            </div>

            <div class="modal-footer">
              <button type="button" class="btn-cancel" (click)="closeReceiveModal()">Cancelar</button>
              <button type="submit" class="btn-primary" [disabled]="!canReceive || isReceiving">
                <mat-spinner aria-label="Procesando" diameter="18" *ngIf="isReceiving"></mat-spinner>
                <span *ngIf="!isReceiving">Confirmar Entrada a Inventario</span>
              </button>
            </div>
          </form>
        </div>
      </dialog>
    </div>
  `,
  styles: [`
    .purchases-page { display: flex; flex-direction: column; gap: 20px; }
    .page-header { display: flex; justify-content: space-between; align-items: center; h1 { font-size: 1.5rem; font-weight: 700; } p { font-size: 0.85rem; color: var(--text-muted); } }

    .action-cell {
      display: flex; gap: 8px; align-items: center;
    }

    .btn-approve {
      display: inline-flex; align-items: center; gap: 4px; padding: 6px 12px;
      background: #2563eb; color: white; border: none; border-radius: 6px; font-size: 0.78rem; font-weight: 600; cursor: pointer;
      &:hover { opacity: 0.9; }
    }

    .btn-receive {
      display: inline-flex; align-items: center; gap: 4px; padding: 6px 12px;
      background: #00695e; color: white; border: none; border-radius: 6px; font-size: 0.78rem; font-weight: 600; cursor: pointer;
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
      width: 100%; max-width: 700px; max-height: 90vh;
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
      border: 1px solid var(--border-color); border-radius: 8px; padding: 16px; background: rgba(0,0,0,0.01);
      .items-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; h3 { font-size: 0.95rem; font-weight: 600; } }
      .btn-add-item { min-height: 42px; background: transparent; border: 1px dashed var(--accent); color: var(--accent); padding: 4px 10px; border-radius: 6px; font-size: 0.75rem; cursor: pointer; display: flex; align-items: center; gap: 4px; }
      .item-row { display: grid; gap: 12px; align-items: flex-end; margin-bottom: 10px; }
      .btn-remove { background: none; border: none; color: var(--ink-red); cursor: pointer; padding-bottom: 8px; }
    }

    .receive-row {
      display: flex; justify-content: space-between; align-items: center;
      padding: 12px 14px; border: 1px solid var(--border-color); border-radius: 8px; margin-bottom: 10px;
      .prod-desc { display: flex; flex-direction: column; gap: 2px; }
      .qty-field { width: 140px; margin-bottom: 0; }
    }

    .receive-hint {
      font-size: 0.85rem; color: var(--text-muted); line-height: 1.4;
      background: rgba(37, 99, 235, 0.06); padding: 10px 14px; border-radius: 8px; border-left: 3px solid var(--color-primary);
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
    .text-muted { color: var(--text-muted); font-size: 0.75rem; }
    .text-sm { font-size: 0.85rem; }
    .text-center { text-align: center; }
    .py-4 { padding: 16px; }
    .mt-2 { margin-top: 8px; }
  `]
})
export class PurchasesComponent implements OnInit {
  private auth = inject(AuthService);
  get canManage() { return this.auth.hasRole("ROLE_ADMIN") || this.auth.hasRole("ROLE_MANAGER"); }
  private erpService = inject(ErpService);
  private fb = inject(FormBuilder);
  private notify = inject(NotificationService);

  purchaseOrders: PurchaseOrder[] = [];
  suppliers: Supplier[] = [];
  warehouses: Warehouse[] = [];
  products: Product[] = [];
  isLoading = true;

  showModal = false;
  isSaving = false;

  showReceiveModal = false;
  isReceiving = false;
  selectedPo: PurchaseOrder | null = null;

  poForm: FormGroup = this.fb.group({
    supplierId: [null, [Validators.required]],
    targetWarehouseId: [null, [Validators.required]],
    notes: [''],
    items: this.fb.array([])
  });

  receiveForm: FormGroup = this.fb.group({
    notes: [''],
    items: this.fb.array([])
  });

  get itemsArray(): FormArray {
    return this.poForm.get('items') as FormArray;
  }

  get receiveItemsArray(): FormArray {
    return this.receiveForm.get('items') as FormArray;
  }

  ngOnInit(): void {
    this.erpService.getSuppliers().subscribe({ next: res => this.suppliers = res.data });
    this.erpService.getWarehouses().subscribe({ next: res => this.warehouses = res.data });
    this.erpService.getProducts({ size: 100 }).subscribe({ next: res => this.products = res.data.content });
    this.loadOrders();
  }

  loadOrders(): void {
    this.isLoading = true;
    this.erpService.getPurchaseOrders().subscribe({
      next: (res) => {
        this.purchaseOrders = res.data.content;
        this.isLoading = false;
      },
      error: () => this.isLoading = false
    });
  }

  openCreateModal(): void {
    this.poForm.reset();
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
      quantity: [1, [Validators.required, Validators.min(1)]],
      unitPrice: [0, [Validators.required, Validators.min(0)]]
    }));
  }

  removeItem(index: number): void {
    this.itemsArray.removeAt(index);
  }

  onProductSelected(index: number): void {
    const itemGroup = this.itemsArray.at(index);
    const prdId = itemGroup.get('productId')?.value;
    const prod = this.products.find(p => p.productId === prdId);
    if (prod) {
      itemGroup.patchValue({ unitPrice: prod.costPrice });
    }
  }

  savePo(): void {
    if (this.isSaving || !this.itemsArray.length || this.poForm.invalid) return;

    this.isSaving = true;
    this.erpService.createPurchaseOrder(this.poForm.value).subscribe({
      next: (res) => {
        this.isSaving = false;
        this.notify.success(`Orden de compra ${res.data.poNumber} generada en estado PENDIENTE.`);
        this.closeModal();
        this.loadOrders();
      },
      error: () => this.isSaving = false
    });
  }

  approvePo(poId: number): void {
    this.erpService.approvePurchaseOrder(poId).subscribe({
      next: (res) => {
        this.notify.success(`Orden ${res.data.poNumber} aprobada para recepción de mercancía.`);
        this.loadOrders();
      }
    });
  }

  openReceiveModal(po: PurchaseOrder): void {
    this.selectedPo = po;
    this.receiveItemsArray.clear();
    this.receiveForm.reset();

    for (const item of po.items) {
      const pending = item.quantityOrdered - (item.quantityReceived || 0);
      this.receiveItemsArray.push(this.fb.group({
        poItemId: [item.poItemId, [Validators.required]],
        quantityReceived: [Math.max(0, pending), [Validators.required, Validators.min(0), Validators.max(Math.max(0, pending)), Validators.pattern(/^\d+(\.\d{1,4})?$/)]]
      }));
    }

    this.showReceiveModal = true;
  }

  closeReceiveModal(): void {
    this.showReceiveModal = false;
    this.selectedPo = null;
  }

  get canReceive(): boolean {
    return this.receiveForm.valid && this.receiveItemsArray.controls.some(row => row.value.quantityReceived > 0);
  }

  submitReceive(): void {
    if (this.isReceiving || !this.canReceive || !this.selectedPo) return;

    this.isReceiving = true;
    const items = this.receiveItemsArray.controls.map(row => row.value).filter(row => row.quantityReceived > 0);
    this.erpService.receiveGoods(this.selectedPo.poId, { ...this.receiveForm.value, items }).subscribe({
      next: (res) => {
        this.isReceiving = false;
        this.notify.success(`Mercancía ingresada a inventario para la OC ${res.data.poNumber}.`);
        this.closeReceiveModal();
        this.loadOrders();
      },
      error: () => this.isReceiving = false
    });
  }

  getStatusBadge(status: OrderStatus): string {
    switch (status) {
      case 'RECEIVED': return 'badge-success';
      case 'APPROVED': return 'badge-info';
      case 'PARTIALLY_RECEIVED': return 'badge-warning';
      case 'PENDING': return 'badge-neutral';
      case 'CANCELLED': return 'badge-danger';
      default: return 'badge-neutral';
    }
  }

  getStatusLabel(status: OrderStatus): string {
    switch (status) {
      case 'RECEIVED': return 'RECIBIDA';
      case 'APPROVED': return 'APROBADA';
      case 'PARTIALLY_RECEIVED': return 'PARCIAL';
      case 'PENDING': return 'PENDIENTE';
      case 'CANCELLED': return 'CANCELADA';
      default: return status;
    }
  }
}
