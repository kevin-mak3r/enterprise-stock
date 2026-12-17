import { ChangeDetectionStrategy } from '@angular/core';
import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { AuthService } from '../../core/services/auth.service';
import { NotificationService } from '../../core/services/notification.service';
import { ThemeService } from '../../core/services/theme.service';

@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
  selector: 'app-login',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule
  ],
  template: `
    <div role="main" class="login-wrapper">
      <div class="login-box">
        <div class="brand-header">
          <div class="brand-badge">
            <mat-icon>inventory_2</mat-icon>
          </div>
          <h1>EnterpriseStock</h1>
          <p>Inventario, compras y logística</p>

        </div>

        <div class="login-card">
          <h2>Acceso al sistema</h2>
          <p class="subtitle">Usa tu cuenta para acceder al inventario</p>

          <form [formGroup]="loginForm" (ngSubmit)="onSubmit()">
            <div class="form-group">
              <label for="username">Usuario</label>
              <input id="username" autocomplete="username" type="text" formControlName="username" placeholder="Ej: admin" class="custom-input">
              <span class="error-msg" *ngIf="loginForm.get('username')?.touched && loginForm.get('username')?.invalid">
                El usuario es requerido
              </span>
            </div>

            <div class="form-group">
              <label for="password">Contraseña</label>
              <input #passwordField id="password" autocomplete="current-password" type="password" formControlName="password" placeholder="••••••••" class="custom-input">
              <span class="error-msg" *ngIf="loginForm.get('password')?.touched && loginForm.get('password')?.invalid">
                La contraseña es requerida
              </span>
            </div>

            <button type="submit" class="submit-btn" [disabled]="loginForm.invalid || isLoading">
              <mat-spinner aria-label="Procesando" diameter="20" *ngIf="isLoading"></mat-spinner>
              <span *ngIf="!isLoading">Iniciar sesión</span>
            </button>
          </form>

          <!-- Acceso Rápido para Pruebas y Demostración -->
          <a href="/assets/demo/index.html" style="display:block;text-align:center;padding:14px;color:inherit;font-weight:700">Explorar demo sin contraseña →</a>
          <div class="demo-box">
            <span class="demo-title">Elige un perfil de prueba e introduce su contraseña</span>
            <div class="demo-buttons">
              <button type="button" class="demo-btn" (click)="quickLogin('admin', passwordField)" [disabled]="isLoading">
                <mat-icon>admin_panel_settings</mat-icon>
                <span>Admin</span>
              </button>
              <button type="button" class="demo-btn" (click)="quickLogin('manager', passwordField)" [disabled]="isLoading">
                <mat-icon>manage_accounts</mat-icon>
                <span>Manager</span>
              </button>
              <button type="button" class="demo-btn" (click)="quickLogin('operator', passwordField)" [disabled]="isLoading">
                <mat-icon>person</mat-icon>
                <span>Operador</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .login-wrapper {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      background: radial-gradient(circle at 50% 20%, #1e293b 0%, #0f172a 100%);
      padding: 20px;
    }

    .login-box {
      width: 100%;
      max-width: 440px;
    }

    .brand-header {
      text-align: center;
      margin-bottom: 24px;

      .brand-badge {
        width: 56px;
        height: 56px;
        background: linear-gradient(135deg, #2563eb, #3b82f6);
        color: white;
        border-radius: 14px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        margin-bottom: 12px;
        box-shadow: 0 8px 16px rgba(37, 99, 235, 0.35);

        mat-icon {
          font-size: 32px;
          width: 32px;
          height: 32px;
        }
      }

      h1 {
        color: #ffffff;
        font-size: 1.6rem;
        font-weight: 700;
        letter-spacing: -0.02em;
        margin-bottom: 4px;
      }

      p {
        color: #94a3b8;
        font-size: 0.85rem;
      }

      .db-indicator {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        background: rgba(16, 185, 129, 0.1);
        border: 1px solid rgba(16, 185, 129, 0.3);
        padding: 4px 10px;
        border-radius: 9999px;
        font-size: 0.72rem;
        color: #10b981;
        margin-top: 10px;

        .dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: #10b981;
        }
      }
    }

    .login-card {
      background: #ffffff;
      border-radius: 16px;
      padding: 32px;
      box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.25), 0 10px 10px -5px rgba(0, 0, 0, 0.04);

      h2 {
        font-size: 1.3rem;
        font-weight: 700;
        color: #0f172a;
        margin-bottom: 4px;
      }

      .subtitle {
        font-size: 0.85rem;
        color: #64748b;
        margin-bottom: 24px;
      }
    }

    .form-group {
      margin-bottom: 18px;

      label {
        display: block;
        font-size: 0.82rem;
        font-weight: 600;
        color: #334155;
        margin-bottom: 6px;
      }

      .custom-input {
        width: 100%;
        padding: 11px 14px;
        border: 1.5px solid #cbd5e1;
        border-radius: 8px;
        font-size: 0.9rem;
        transition: border-color 0.15s ease;

        &:focus {
          outline: none;
          border-color: #2563eb;
          box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.15);
        }
      }

      .error-msg {
        display: block;
        color: #ef4444;
        font-size: 0.75rem;
        margin-top: 4px;
      }
    }

    .submit-btn {
      width: 100%;
      background: #2563eb;
      color: white;
      border: none;
      padding: 12px;
      border-radius: 8px;
      font-weight: 600;
      font-size: 0.92rem;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      transition: background-color 0.2s;
      margin-top: 8px;

      &:hover:not(:disabled) {
        background: #1d4ed8;
      }

      &:disabled {
        opacity: 0.6;
        cursor: not-allowed;
      }
    }

    .demo-box {
      margin-top: 24px;
      padding-top: 20px;
      border-top: 1px solid #e2e8f0;

      .demo-title {
        display: block;
        font-size: 0.75rem;
        color: #64748b;
        font-weight: 600;
        margin-bottom: 10px;
        text-align: center;
      }

      .demo-buttons {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 8px;

        .demo-btn {
          background: #f1f5f9;
          border: 1px solid #cbd5e1;
          border-radius: 8px;
          padding: 8px 4px;
          font-size: 0.75rem;
          font-weight: 600;
          color: #1e293b;
          cursor: pointer;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 4px;
          transition: all 0.15s;

          mat-icon {
            font-size: 18px;
            width: 18px;
            height: 18px;
            color: #2563eb;
          }

          &:hover {
            background: #e2e8f0;
            border-color: #94a3b8;
          }
        }
      }
    }
  `]
})
export class LoginComponent {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private notify = inject(NotificationService);
  private router = inject(Router);

  isLoading = false;

  loginForm: FormGroup = this.fb.group({
    username: ['admin', [Validators.required]],
    password: ['', [Validators.required]]
  });

  onSubmit(): void {
    if (this.isLoading || this.loginForm.invalid) return;

    this.isLoading = true;
    this.authService.login(this.loginForm.value).subscribe({
      next: (res) => {
        this.isLoading = false;

        this.router.navigate(['/dashboard']);
      },
      error: (err) => {
        this.isLoading = false;
      }
    });
  }

  quickLogin(user: string, field: HTMLInputElement): void {
    this.loginForm.setValue({ username: user, password: '' });
    field.focus();
  }
}
