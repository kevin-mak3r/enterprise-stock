import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ErpService } from '../../core/services/erp.service';
import { NotificationService } from '../../core/services/notification.service';
import { Supplier } from '../../core/models/models';

@Component({
  selector: 'app-suppliers',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatIconModule, MatButtonModule, MatProgressSpinnerModule],
  template: `
    <div class="suppliers-page">
      <div class="page-header">
        <div>
          <h1>Directorio de Proveedores Comerciales</h1>
          <p>Gestión de socios de abastecimiento, RUCs y contactos logísticos</p>
        </div>
        <button class="btn-primary" (click)="openCreateModal()">
          <mat-icon>person_add</mat-icon>
          <span>Nuevo Proveedor</span>
        </button>
      </div>

      <div class="erp-card table-card">
        <div class="loading-state" *ngIf="isLoading">
          <mat-spinner diameter="35"></mat-spinner>
          <span>Cargando proveedores...</span>
        </div>

        <div class="table-responsive" *ngIf="!isLoading">
          <table>
            <thead>
              <tr>
                <th>RUC / Tax ID</th>
                <th>Razón Social</th>
                <th>Contacto Principal</th>
                <th>Correo Electrónico</th>
                <th>Teléfono</th>
                <th>Ciudad</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let s of suppliers">
                <td><span class="mono-text font-bold">{{ s.taxId }}</span></td>
                <td><strong>{{ s.companyName }}</strong></td>
                <td>{{ s.contactName || '—' }}</td>
                <td><a [href]="'mailto:' + s.email" class="email-link">{{ s.email }}</a></td>
                <td>{{ s.phone || '—' }}</td>
                <td>{{ s.city || '—' }}</td>
                <td><span class="badge badge-success">ACTIVO</span></td>
              </tr>
              <tr *ngIf="suppliers.length === 0">
                <td colspan="7" class="text-center py-4">No hay proveedores registrados.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- MODAL CREACIÓN PROVEEDOR -->
      <div class="modal-backdrop" *ngIf="showModal">
        <div class="modal-dialog">
          <div class="modal-header">
            <h2>Crear Nuevo Proveedor</h2>
            <button class="close-btn" (click)="closeModal()"><mat-icon>close</mat-icon></button>
          </div>

          <form [formGroup]="supForm" (ngSubmit)="saveSupplier()">
            <div class="modal-body">
              <div class="form-row">
                <div class="form-field">
                  <label>RUC / Tax ID (Número Fiscal) *</label>
                  <input type="text" formControlName="taxId" placeholder="Ej: 20601234567" class="input-ctrl">
                </div>
                <div class="form-field">
                  <label>Ciudad</label>
                  <input type="text" formControlName="city" placeholder="Ej: Lima" class="input-ctrl">
                </div>
              </div>

              <div class="form-field">
                <label>Razón Social / Empresa *</label>
                <input type="text" formControlName="companyName" placeholder="Ej: Aceros y Suministros S.A.C." class="input-ctrl">
              </div>

              <div class="form-row">
                <div class="form-field">
                  <label>Persona de Contacto</label>
                  <input type="text" formControlName="contactName" placeholder="Ej: Miguel Ángel Paredes" class="input-ctrl">
                </div>
                <div class="form-field">
                  <label>Teléfono</label>
                  <input type="text" formControlName="phone" placeholder="Ej: +51 1 4567890" class="input-ctrl">
                </div>
              </div>

              <div class="form-field">
                <label>Correo Electrónico</label>
                <input type="email" formControlName="email" placeholder="ventas@proveedor.pe" class="input-ctrl">
              </div>

              <div class="form-field">
                <label>Dirección Fiscal</label>
                <input type="text" formControlName="address" placeholder="Av. Los Ingenieros 340" class="input-ctrl">
              </div>
            </div>

            <div class="modal-footer">
              <button type="button" class="btn-cancel" (click)="closeModal()">Cancelar</button>
              <button type="submit" class="btn-primary" [disabled]="supForm.invalid || isSaving">
                <mat-spinner diameter="18" *ngIf="isSaving"></mat-spinner>
                <span *ngIf="!isSaving">Guardar en Oracle</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .suppliers-page { display: flex; flex-direction: column; gap: 20px; }
    .page-header { display: flex; justify-content: space-between; align-items: center; h1 { font-size: 1.5rem; font-weight: 700; } p { font-size: 0.85rem; color: var(--text-muted); } }
    .email-link { color: var(--color-primary); text-decoration: none; &:hover { text-decoration: underline; } }

    .modal-backdrop {
      position: fixed; top: 0; left: 0; width: 100%; height: 100%;
      background: rgba(0, 0, 0, 0.55);
      display: flex; align-items: center; justify-content: center;
      z-index: 1000;
    }
    .modal-dialog {
      background: var(--bg-card); border: 1px solid var(--border-color); border-radius: 16px;
      width: 100%; max-width: 550px;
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
    .mono-text { font-family: monospace; font-size: 0.8rem; }
    .font-bold { font-weight: 700; }
    .text-center { text-align: center; }
    .py-4 { padding: 16px; }
  `]
})
export class SuppliersComponent implements OnInit {
  private erpService = inject(ErpService);
  private fb = inject(FormBuilder);
  private notify = inject(NotificationService);

  suppliers: Supplier[] = [];
  isLoading = true;
  showModal = false;
  isSaving = false;

  supForm: FormGroup = this.fb.group({
    taxId: ['', [Validators.required]],
    companyName: ['', [Validators.required]],
    contactName: [''],
    email: [''],
    phone: [''],
    city: [''],
    address: ['']
  });

  ngOnInit(): void {
    this.loadSuppliers();
  }

  loadSuppliers(): void {
    this.isLoading = true;
    this.erpService.getSuppliers().subscribe({
      next: (res) => {
        this.suppliers = res.data;
        this.isLoading = false;
      },
      error: () => this.isLoading = false
    });
  }

  openCreateModal(): void {
    this.supForm.reset();
    this.showModal = true;
  }

  closeModal(): void {
    this.showModal = false;
  }

  saveSupplier(): void {
    if (this.supForm.invalid) return;

    this.isSaving = true;
    this.erpService.createSupplier(this.supForm.value).subscribe({
      next: (res) => {
        this.isSaving = false;
        this.notify.success(`Proveedor '${res.data.companyName}' registrado exitosamente.`);
        this.closeModal();
        this.loadSuppliers();
      },
      error: () => this.isSaving = false
    });
  }
}
