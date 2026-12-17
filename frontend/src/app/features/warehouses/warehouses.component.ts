import { AuthService } from '../../core/services/auth.service';
import { ModalDirective } from '../../modal.directive';
import { ChangeDetectionStrategy } from '@angular/core';
import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ErpService } from '../../core/services/erp.service';
import { NotificationService } from '../../core/services/notification.service';
import { Warehouse } from '../../core/models/models';

@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
  selector: 'app-warehouses',
  standalone: true,
  imports: [ModalDirective, CommonModule, ReactiveFormsModule, MatIconModule, MatButtonModule, MatProgressSpinnerModule],
  template: `
    <div class="warehouses-page">
      <div class="page-header">
        <div>
          <h1>Almacenes</h1>
          <p>Ubicaciones físicas de resguardo y centros de distribución de mercadería</p>
        </div>
        <button *ngIf="canManage" class="btn-primary" (click)="openCreateModal()">
          <mat-icon>add_business</mat-icon>
          <span>Nuevo Almacén</span>
        </button>
      </div>

      <div class="warehouses-grid" *ngIf="!isLoading">
        <div class="erp-card wh-card" *ngFor="let w of warehouses">
          <div class="wh-header">
            <div class="wh-icon">
              <mat-icon>warehouse</mat-icon>
            </div>
            <div class="wh-title">
              <span class="wh-code">{{ w.code }}</span>
              <h3>{{ w.name }}</h3>
            </div>
          </div>

          <div class="wh-details">
            <div class="detail-row">
              <mat-icon>location_on</mat-icon>
              <span>{{ w.address || 'Sin dirección registrada' }}, {{ w.city }}</span>
            </div>
            <div class="detail-row">
              <mat-icon>straighten</mat-icon>
              <span>Capacidad: <strong>{{ w.capacity | number:'1.0-0' }} m³</strong></span>
            </div>
            <div class="detail-row">
              <mat-icon>verified</mat-icon>
              <span>Estado: <span class="badge badge-success">OPERATIVO</span></span>
            </div>
          </div>
        </div>
      </div>

      <!-- MODAL CREACIÓN ALMACÉN -->
      <dialog appModal class="modal-backdrop" aria-labelledby="form-title" *ngIf="showModal" (cancel)="closeModal()">
        <div class="modal-dialog">
          <div class="modal-header">
            <h2 id="form-title">Crear Nuevo Almacén</h2>
            <button type="button" aria-label="Cerrar formulario" class="close-btn" (click)="closeModal()"><mat-icon>close</mat-icon></button>
          </div>

          <form [formGroup]="whForm" (ngSubmit)="saveWarehouse()">
            <div class="modal-body">
              <div class="form-row">
                <div class="form-field">
                  <label for="warehouses-1">Código Almacén *</label>
                  <input id="warehouses-1" type="text" formControlName="code" placeholder="Ej: ALM-SUR-04" class="input-ctrl">
                </div>
                <div class="form-field">
                  <label for="warehouses-2">Ciudad *</label>
                  <input id="warehouses-2" type="text" formControlName="city" placeholder="Ej: Cusco" class="input-ctrl">
                </div>
              </div>

              <div class="form-field">
                <label for="warehouses-3">Nombre del Almacén *</label>
                <input id="warehouses-3" type="text" formControlName="name" placeholder="Ej: Centro de Distribución Sur" class="input-ctrl">
              </div>

              <div class="form-field">
                <label for="warehouses-4">Dirección</label>
                <input id="warehouses-4" type="text" formControlName="address" placeholder="Ej: Av. Industrial 450" class="input-ctrl">
              </div>

              <div class="form-field">
                <label for="warehouses-5">Capacidad Estimada (m³)</label>
                <input id="warehouses-5" type="number" formControlName="capacity" placeholder="Ej: 30000" class="input-ctrl">
              </div>
            </div>

            <div class="modal-footer">
              <button type="button" class="btn-cancel" (click)="closeModal()">Cancelar</button>
              <button type="submit" class="btn-primary" [disabled]="whForm.invalid || isSaving">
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
    .warehouses-page { display: flex; flex-direction: column; gap: 20px; }
    .page-header { display: flex; justify-content: space-between; align-items: center; h1 { font-size: 1.5rem; font-weight: 700; } p { font-size: 0.85rem; color: var(--text-muted); } }

    .warehouses-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 320px), 1fr));
      gap: 20px;
    }

    .wh-card {
      min-width: 0;
      overflow-wrap: anywhere;
      padding: 24px;
      display: flex;
      flex-direction: column;
      gap: 16px;

      .wh-header {
        display: flex;
        align-items: center;
        gap: 14px;

        .wh-icon {
          width: 48px;
          height: 48px;
          border-radius: 12px;
          background: rgba(37, 99, 235, 0.12);
          color: var(--ink-blue);
          display: flex;
          align-items: center;
          justify-content: center;
          mat-icon { font-size: 26px; width: 26px; height: 26px; }
        }

        .wh-title {
          display: flex;
          flex-direction: column;
          .wh-code { font-family: monospace; font-size: 0.75rem; color: var(--ink-blue); font-weight: 700; }
          h3 { font-size: 1.1rem; font-weight: 700; margin: 0; }
        }
      }

      .wh-details {
        display: flex;
        flex-direction: column;
        gap: 10px;
        padding-top: 12px;
        border-top: 1px solid var(--border-color);

        .detail-row {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 0.85rem;
          color: var(--text-muted);
          mat-icon { font-size: 18px; width: 18px; height: 18px; color: var(--text-muted); }
        }
      }
    }

    .modal-backdrop {
      position: fixed; top: 0; left: 0; width: 100%; height: 100%;
      background: rgba(0, 0, 0, 0.55);
      display: flex; align-items: center; justify-content: center;
      z-index: 1000;
    }
    .modal-dialog {
      background: var(--bg-card); border: 1px solid var(--border-color); border-radius: 16px;
      width: 100%; max-width: 500px;
    }
    .modal-header {
      display: flex; justify-content: space-between; align-items: center;
      padding: 20px 24px; border-bottom: 1px solid var(--border-color);
      h2 { font-size: 1.25rem; font-weight: 700; }
      .close-btn { background: none; border: none; color: var(--text-muted); cursor: pointer; }
    }
    .modal-body { padding: 24px; display: flex; flex-direction: column; gap: 14px; }
    .form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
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
  `]
})
export class WarehousesComponent implements OnInit {
  private auth = inject(AuthService);
  get canManage() { return this.auth.hasRole("ROLE_ADMIN") || this.auth.hasRole("ROLE_MANAGER"); }
  private erpService = inject(ErpService);
  private fb = inject(FormBuilder);
  private notify = inject(NotificationService);

  warehouses: Warehouse[] = [];
  isLoading = true;
  showModal = false;
  isSaving = false;

  whForm: FormGroup = this.fb.group({
    code: ['', [Validators.required]],
    name: ['', [Validators.required]],
    address: [''],
    city: ['', [Validators.required]],
    capacity: [10000, [Validators.min(0)]]
  });

  ngOnInit(): void {
    this.loadWarehouses();
  }

  loadWarehouses(): void {
    this.isLoading = true;
    this.erpService.getWarehouses().subscribe({
      next: (res) => {
        this.warehouses = res.data;
        this.isLoading = false;
      },
      error: () => this.isLoading = false
    });
  }

  openCreateModal(): void {
    this.whForm.reset({ capacity: 10000 });
    this.showModal = true;
  }

  closeModal(): void {
    this.showModal = false;
  }

  saveWarehouse(): void {
    if (this.whForm.invalid) return;

    this.isSaving = true;
    this.erpService.createWarehouse(this.whForm.value).subscribe({
      next: (res) => {
        this.isSaving = false;
        this.notify.success(`Almacén '${res.data.name}' creado exitosamente.`);
        this.closeModal();
        this.loadWarehouses();
      },
      error: () => this.isSaving = false
    });
  }
}
