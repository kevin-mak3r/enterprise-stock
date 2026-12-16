import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatTooltipModule } from '@angular/material/tooltip';
import { AuthService } from '../core/services/auth.service';
import { ThemeService } from '../core/services/theme.service';

@Component({
  selector: 'app-main-layout',
  standalone: true,
  imports: [CommonModule, RouterModule, MatIconModule, MatButtonModule, MatTooltipModule],
  template: `
    <div class="erp-container">
      <!-- SIDEBAR NAVEGACIÓN -->
      <aside class="sidebar">
        <div class="sidebar-brand">
          <div class="brand-logo">
            <mat-icon>inventory_2</mat-icon>
          </div>
          <div class="brand-text">
            <h2>EnterpriseStock</h2>
            <span>ERP INVENTARIOS</span>
          </div>
        </div>

        <nav class="sidebar-nav">
          <div class="nav-section-title">PRINCIPAL</div>
          <a routerLink="/dashboard" routerLinkActive="active" class="nav-item">
            <mat-icon>dashboard</mat-icon>
            <span>Dashboard</span>
          </a>

          <div class="nav-section-title">CONTROL DE INVENTARIO</div>
          <a routerLink="/movements" routerLinkActive="active" class="nav-item">
            <mat-icon>swap_vert</mat-icon>
            <span>Movimientos & Stock</span>
          </a>
          <a routerLink="/kardex" routerLinkActive="active" class="nav-item">
            <mat-icon>receipt_long</mat-icon>
            <span>Kardex Valorizado</span>
          </a>
          <a routerLink="/alerts" routerLinkActive="active" class="nav-item">
            <mat-icon>notification_important</mat-icon>
            <span>Alertas de Stock</span>
          </a>
          <a routerLink="/transfers" routerLinkActive="active" class="nav-item">
            <mat-icon>local_shipping</mat-icon>
            <span>Transferencias</span>
          </a>

          <div class="nav-section-title">COMPRAS Y CATÁLOGO</div>
          <a routerLink="/products" routerLinkActive="active" class="nav-item">
            <mat-icon>category</mat-icon>
            <span>Catálogo Productos</span>
          </a>
          <a routerLink="/purchases" routerLinkActive="active" class="nav-item">
            <mat-icon>shopping_cart</mat-icon>
            <span>Órdenes de Compra</span>
          </a>
          <a routerLink="/warehouses" routerLinkActive="active" class="nav-item">
            <mat-icon>warehouse</mat-icon>
            <span>Almacenes</span>
          </a>
          <a routerLink="/suppliers" routerLinkActive="active" class="nav-item">
            <mat-icon>business</mat-icon>
            <span>Proveedores</span>
          </a>
        </nav>

        <div class="sidebar-footer">
          <div class="db-pill">
            <span class="status-dot"></span>
            <span>Oracle Free (FREEPDB1)</span>
          </div>
        </div>
      </aside>

      <!-- CONTENEDOR PRINCIPAL CON TOPBAR -->
      <div class="main-content">
        <!-- TOPBAR -->
        <header class="topbar">
          <div class="topbar-left">
            <span class="breadcrumb-app">EnterpriseStock ERP</span>
            <span class="breadcrumb-separator">/</span>
            <span class="breadcrumb-active">Módulo de Gestión</span>
          </div>

          <div class="topbar-right">
            <!-- Selector Dark / Light Mode -->
            <button mat-icon-button (click)="themeService.toggleTheme()" matTooltip="Alternar Modo Oscuro/Claro" class="theme-toggle">
              <mat-icon>{{ themeService.isDarkMode() ? 'light_mode' : 'dark_mode' }}</mat-icon>
            </button>

            <!-- Info Usuario Activo -->
            <div class="user-badge" *ngIf="authService.currentUser() as user">
              <div class="user-avatar">
                {{ user.fullName.charAt(0) }}
              </div>
              <div class="user-info">
                <span class="user-name">{{ user.fullName }}</span>
                <span class="user-role badge badge-info">{{ user.roles[0] || 'USUARIO' }}</span>
              </div>
            </div>

            <!-- Botón Salir -->
            <button mat-icon-button color="warn" (click)="authService.logout()" matTooltip="Cerrar Sesión">
              <mat-icon>logout</mat-icon>
            </button>
          </div>
        </header>

        <!-- ROUTER OUTLET -->
        <main class="page-body">
          <router-outlet></router-outlet>
        </main>
      </div>
    </div>
  `,
  styles: [`
    .erp-container {
      display: flex;
      height: 100vh;
      overflow: hidden;
    }

    .sidebar {
      width: 260px;
      background: var(--bg-sidebar);
      color: var(--text-sidebar);
      display: flex;
      flex-direction: column;
      flex-shrink: 0;
      border-right: 1px solid rgba(255, 255, 255, 0.05);
    }

    .sidebar-brand {
      padding: 24px 20px;
      display: flex;
      align-items: center;
      gap: 12px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.08);

      .brand-logo {
        background: linear-gradient(135deg, #2563eb, #3b82f6);
        color: white;
        width: 40px;
        height: 40px;
        border-radius: 10px;
        display: flex;
        align-items: center;
        justify-content: center;
      }

      .brand-text h2 {
        font-size: 1.1rem;
        font-weight: 700;
        letter-spacing: -0.02em;
        margin: 0;
      }

      .brand-text span {
        font-size: 0.65rem;
        color: var(--text-sidebar-muted);
        letter-spacing: 0.08em;
        font-weight: 600;
      }
    }

    .sidebar-nav {
      flex: 1;
      padding: 16px 12px;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 4px;

      .nav-section-title {
        font-size: 0.68rem;
        font-weight: 700;
        color: var(--text-sidebar-muted);
        letter-spacing: 0.08em;
        padding: 12px 10px 4px 10px;
      }

      .nav-item {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 10px 14px;
        border-radius: 8px;
        color: var(--text-sidebar-muted);
        text-decoration: none;
        font-size: 0.875rem;
        font-weight: 500;
        transition: all 0.15s ease;

        mat-icon {
          font-size: 20px;
          width: 20px;
          height: 20px;
        }

        &:hover {
          background: rgba(255, 255, 255, 0.06);
          color: #ffffff;
        }

        &.active {
          background: var(--sidebar-active-bg);
          color: #ffffff;
          font-weight: 600;
        }
      }
    }

    .sidebar-footer {
      padding: 16px;
      border-top: 1px solid rgba(255, 255, 255, 0.08);

      .db-pill {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        background: rgba(255, 255, 255, 0.05);
        padding: 6px 12px;
        border-radius: 9999px;
        font-size: 0.72rem;
        color: #94a3b8;

        .status-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: #10b981;
          box-shadow: 0 0 6px rgba(16, 185, 129, 0.6);
        }
      }
    }

    .main-content {
      flex: 1;
      display: flex;
      flex-direction: column;
      overflow: hidden;
      background: var(--bg-app);
    }

    .topbar {
      height: 64px;
      background: var(--topbar-bg);
      border-bottom: 1px solid var(--border-color);
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 24px;
      flex-shrink: 0;

      .topbar-left {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 0.875rem;

        .breadcrumb-app {
          color: var(--text-muted);
        }
        .breadcrumb-separator {
          color: var(--text-muted);
        }
        .breadcrumb-active {
          font-weight: 600;
          color: var(--text-main);
        }
      }

      .topbar-right {
        display: flex;
        align-items: center;
        gap: 16px;

        .user-badge {
          display: flex;
          align-items: center;
          gap: 10px;

          .user-avatar {
            width: 34px;
            height: 34px;
            border-radius: 50%;
            background: linear-gradient(135deg, #2563eb, #1d4ed8);
            color: white;
            font-weight: 700;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 0.9rem;
          }

          .user-info {
            display: flex;
            flex-direction: column;
            .user-name {
              font-size: 0.85rem;
              font-weight: 600;
            }
          }
        }
      }
    }

    .page-body {
      flex: 1;
      overflow-y: auto;
      padding: 24px;
    }
  `]
})
export class MainLayoutComponent {
  authService = inject(AuthService);
  themeService = inject(ThemeService);
}
