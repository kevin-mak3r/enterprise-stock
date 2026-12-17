import { FullValueDirective } from '../../full-value.directive';
import { AuthService } from '../../core/services/auth.service';
import { ModalDirective } from '../../modal.directive';
import { ChangeDetectionStrategy } from '@angular/core';
import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule } from '@angular/material/dialog';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ErpService } from '../../core/services/erp.service';
import { NotificationService } from '../../core/services/notification.service';
import { Product, Category } from '../../core/models/models';

@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
  selector: 'app-products',
  standalone: true,
  imports: [FullValueDirective, ModalDirective, CommonModule, ReactiveFormsModule, MatIconModule, MatButtonModule, MatDialogModule, MatProgressSpinnerModule],
  template: `
    <div class="products-page">
      <!-- HEADER -->
      <div class="page-header">
        <div>
          <h1>Productos</h1>
          <p>Administración de SKUs, precios de costo/venta y niveles de reposición</p>
        </div>
        <button *ngIf="canManage" class="btn-primary" (click)="openCreateModal()">
          <mat-icon>add</mat-icon>
          <span>Nuevo Producto</span>
        </button>
      </div>

      <!-- FILTROS -->
      <div class="erp-card filter-card">
        <div class="filter-group">
          <mat-icon>search</mat-icon>
          <input type="text" placeholder="Buscar por SKU o nombre..." [formControl]="searchControl" class="filter-input" aria-label="Buscar por SKU o nombre">
        </div>

        <div class="filter-group">
          <mat-icon>category</mat-icon>
          <select [formControl]="categoryControl" class="filter-select" aria-label="Categoría">
            <option [ngValue]="null">Todas las Categorías</option>
            <option *ngFor="let cat of categories" [ngValue]="cat.categoryId">{{ cat.name }}</option>
          </select>
        </div>

        <button class="btn-refresh" (click)="loadProducts()" title="Refrescar">
          <mat-icon>refresh</mat-icon>
        </button>
      </div>

      <!-- TABLA DE PRODUCTOS -->
      <div class="erp-card table-card">
        <div class="loading-state" role="status" *ngIf="isLoading">
          <mat-spinner aria-label="Procesando" diameter="35"></mat-spinner>
          <span>Cargando productos...</span>
        </div>

        <div class="table-responsive" role="region" aria-label="Resultados, desplazamiento horizontal" tabindex="0" *ngIf="!isLoading">
          <table>
            <thead>
              <tr>
                <th scope="col">SKU</th>
                <th scope="col">Código de Barras</th>
                <th scope="col">Producto</th>
                <th scope="col">Categoría</th>
                <th scope="col">Costo</th>
                <th scope="col">Precio Venta</th>
                <th scope="col">Stock Total</th>
                <th scope="col">Mín / Máx</th>
                <th scope="col">Estado</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let p of products">
                <td><span class="sku-badge">{{ p.sku }}</span></td>
                <td><span class="mono-text">{{ p.barcode || '—' }}</span></td>
                <td>
                  <strong>{{ p.name }}</strong>
                  <div class="sub-text">{{ p.description }}</div>
                </td>
                <td>{{ p.categoryName }}</td>
                <td>S/ {{ p.costPrice | number:'1.2-2' }}</td>
                <td><strong>S/ {{ p.sellingPrice | number:'1.2-2' }}</strong></td>
                <td>
                  <span class="stock-pill" [ngClass]="p.totalStock! <= p.minStockLevel ? 'stock-low' : 'stock-ok'">
                    {{ p.totalStock | number:'1.2-2' }} {{ p.unitOfMeasure }}
                  </span>
                </td>
                <td>{{ p.minStockLevel }} / {{ p.maxStockLevel }}</td>
                <td>
                  <span class="badge" [ngClass]="p.isActive === 1 ? 'badge-success' : 'badge-neutral'">
                    {{ p.isActive === 1 ? 'ACTIVO' : 'INACTIVO' }}
                  </span>
                </td>
              </tr>
              <tr *ngIf="products.length === 0">
                <td colspan="9" class="text-center py-4">No se encontraron productos coincidentes.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- MODAL CREACIÓN DE PRODUCTO -->
      <dialog appModal class="modal-backdrop" aria-labelledby="form-title" *ngIf="showModal" (cancel)="closeModal()">
        <div class="modal-dialog">
          <div class="modal-header">
            <h2 id="form-title">Crear Nuevo Producto</h2>
            <button type="button" aria-label="Cerrar formulario" class="close-btn" (click)="closeModal()">
              <mat-icon>close</mat-icon>
            </button>
          </div>

          <form [formGroup]="productForm" (ngSubmit)="saveProduct()">
            <div class="modal-body">
              <div class="form-row">
                <div class="form-field">
                  <label for="products-1">SKU (Código único) *</label>
                  <input id="products-1" type="text" formControlName="sku" placeholder="Ej: PRD-LPT-010" class="input-ctrl">
                </div>
                <div class="form-field">
                  <label for="products-2">Código de Barras</label>
                  <input id="products-2" type="text" formControlName="barcode" placeholder="Ej: 775123456789" class="input-ctrl">
                </div>
              </div>

              <div class="form-field">
                <label for="products-3">Nombre del Producto *</label>
                <input id="products-3" type="text" formControlName="name" placeholder="Ej: Laptop Dell XPS 15" class="input-ctrl">
              </div>

              <div class="form-field">
                <label for="products-4">Descripción</label>
                <textarea id="products-4" formControlName="description" rows="2" placeholder="Detalles técnicos..." class="input-ctrl"></textarea>
              </div>

              <div class="form-row">
                <div class="form-field">
                  <label for="products-5">Categoría *</label>
                  <select appFullValue id="products-5" formControlName="categoryId" class="input-ctrl">
                    <option [ngValue]="null">Seleccione Categoría</option>
                    <option *ngFor="let cat of categories" [ngValue]="cat.categoryId">{{ cat.name }}</option>
                  </select>
                </div>
                <div class="form-field">
                  <label for="products-6">Unidad de Medida</label>
                  <input id="products-6" type="text" formControlName="unitOfMeasure" placeholder="UND, PAR, CJA..." class="input-ctrl">
                </div>
              </div>

              <div class="form-row">
                <div class="form-field">
                  <label for="products-7">Precio Costo (S/) *</label>
                  <input id="products-7" type="number" step="0.01" formControlName="costPrice" class="input-ctrl">
                </div>
                <div class="form-field">
                  <label for="products-8">Precio Venta (S/) *</label>
                  <input id="products-8" type="number" step="0.01" formControlName="sellingPrice" class="input-ctrl">
                </div>
              </div>

              <div class="form-row">
                <div class="form-field">
                  <label for="products-9">Stock Mínimo Alerta</label>
                  <input id="products-9" type="number" formControlName="minStockLevel" class="input-ctrl">
                </div>
                <div class="form-field">
                  <label for="products-10">Stock Máximo Capacidad</label>
                  <input id="products-10" type="number" formControlName="maxStockLevel" class="input-ctrl">
                </div>
              </div>
            </div>

            <div class="modal-footer">
              <button type="button" class="btn-cancel" (click)="closeModal()">Cancelar</button>
              <button type="submit" class="btn-primary" [disabled]="productForm.invalid || isSaving">
                <mat-spinner aria-label="Procesando" diameter="18" *ngIf="isSaving"></mat-spinner>
                <span *ngIf="!isSaving">Guardar en Oracle</span>
              </button>
            </div>
          </form>
        </div>
      </dialog>
    </div>
  `,
  styles: [`
    .products-page {
      display: flex;
      flex-direction: column;
      gap: 20px;
    }

    .page-header {
      display: flex;
      justify-content: space-between;
      align-items: center;

      h1 { font-size: 1.5rem; font-weight: 700; }
      p { font-size: 0.85rem; color: var(--text-muted); }
    }

    .filter-card {
      display: flex;
      gap: 16px;
      align-items: center;
      padding: 14px 20px;

      .filter-group {
        display: flex;
        align-items: center;
        gap: 8px;
        background: var(--bg-app);
        border: 1px solid var(--border-color);
        border-radius: 8px;
        padding: 6px 12px;
        flex: 1;

        mat-icon { color: var(--text-muted); font-size: 20px; width: 20px; height: 20px; }

        .filter-input, .filter-select {
          border: none;
          background: transparent;
          color: var(--text-main);
          width: 100%;
          outline: none;
          font-size: 0.875rem;
        }
      }

      .btn-refresh {
        background: var(--bg-app);
        border: 1px solid var(--border-color);
        color: var(--text-main);
        border-radius: 8px;
        padding: 8px 12px;
        cursor: pointer;
        display: flex;
        align-items: center;

        &:hover { background: var(--table-hover); }
      }
    }

    .sku-badge {
      font-family: monospace;
      font-weight: 700;
      color: var(--accent);
      background: rgba(37, 99, 235, 0.1);
      padding: 3px 8px;
      border-radius: 6px;
    }

    .sub-text {
      font-size: 0.75rem;
      color: var(--text-muted);
    }

    .stock-pill {
      font-weight: 700;
      padding: 4px 10px;
      border-radius: 6px;
      font-size: 0.85rem;

      &.stock-ok {
        background: rgba(16, 185, 129, 0.15);
        color: var(--ink-green);
      }
      &.stock-low {
        background: rgba(239, 68, 68, 0.15);
        color: var(--ink-red);
      }
    }

    .mono-text { font-family: monospace; font-size: 0.8rem; }
    .text-center { text-align: center; }
    .py-4 { padding-top: 16px; padding-bottom: 16px; }

    /* Modal Backdrop */
    .modal-backdrop {
      position: fixed;
      top: 0; left: 0; width: 100%; height: 100%;
      background: rgba(0, 0, 0, 0.55);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 1000;
      backdrop-filter: blur(2px);
    }

    .modal-dialog {
      background: var(--bg-card);
      border: 1px solid var(--border-color);
      border-radius: 16px;
      width: 100%;
      max-width: 600px;
      max-height: 90vh;
      overflow-y: auto;
      box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.35);
    }

    .modal-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 20px 24px;
      border-bottom: 1px solid var(--border-color);

      h2 { font-size: 1.25rem; font-weight: 700; }
      .close-btn {
        background: none; border: none; color: var(--text-muted);
        cursor: pointer;
        &:hover { color: var(--text-main); }
      }
    }

    .modal-body {
      padding: 24px;
      display: flex;
      flex-direction: column;
      gap: 16px;

      .form-row {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 16px;
      }

      .form-field {
        display: flex;
        flex-direction: column;
        gap: 6px;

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
    }

    .modal-footer {
      display: flex;
      justify-content: flex-end;
      gap: 12px;
      padding: 16px 24px;
      border-top: 1px solid var(--border-color);

      .btn-cancel {
        background: transparent;
        border: 1px solid var(--border-color);
        color: var(--text-main);
        padding: 10px 18px;
        border-radius: 8px;
        cursor: pointer;
      }
    }
  `]
})
export class ProductsComponent implements OnInit {
  private auth = inject(AuthService);
  get canManage() { return this.auth.hasRole("ROLE_ADMIN") || this.auth.hasRole("ROLE_MANAGER"); }
  private erpService = inject(ErpService);
  private fb = inject(FormBuilder);
  private notify = inject(NotificationService);

  products: Product[] = [];
  categories: Category[] = [];
  isLoading = true;
  showModal = false;
  isSaving = false;

  searchControl = this.fb.control('');
  categoryControl = this.fb.control<number | null>(null);

  productForm: FormGroup = this.fb.group({
    sku: ['', [Validators.required]],
    barcode: [''],
    name: ['', [Validators.required]],
    description: [''],
    categoryId: [null, [Validators.required]],
    unitOfMeasure: ['UND'],
    costPrice: [0, [Validators.required, Validators.min(0)]],
    sellingPrice: [0, [Validators.required, Validators.min(0)]],
    minStockLevel: [5, [Validators.required, Validators.min(0)]],
    maxStockLevel: [1000, [Validators.required, Validators.min(1)]]
  });

  ngOnInit(): void {
    this.loadCategories();
    this.loadProducts();

    this.searchControl.valueChanges.subscribe(() => this.loadProducts());
    this.categoryControl.valueChanges.subscribe(() => this.loadProducts());
  }

  loadCategories(): void {
    this.erpService.getCategories().subscribe({
      next: (res) => this.categories = res.data
    });
  }

  loadProducts(): void {
    this.isLoading = true;
    this.erpService.getProducts({
      search: this.searchControl.value || undefined,
      categoryId: this.categoryControl.value || undefined
    }).subscribe({
      next: (res) => {
        this.products = res.data.content;
        this.isLoading = false;
      },
      error: () => this.isLoading = false
    });
  }

  openCreateModal(): void {
    this.productForm.reset({
      unitOfMeasure: 'UND',
      costPrice: 0,
      sellingPrice: 0,
      minStockLevel: 5,
      maxStockLevel: 1000
    });
    this.showModal = true;
  }

  closeModal(): void {
    this.showModal = false;
  }

  saveProduct(): void {
    if (this.productForm.invalid) return;

    this.isSaving = true;
    this.erpService.createProduct(this.productForm.value).subscribe({
      next: (res) => {
        this.isSaving = false;
        this.notify.success(`Producto '${res.data.sku}' creado e inicializado en almacenes.`);
        this.closeModal();
        this.loadProducts();
      },
      error: () => this.isSaving = false
    });
  }
}
