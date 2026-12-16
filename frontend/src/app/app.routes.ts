import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { MainLayoutComponent } from './layout/main-layout.component';
import { LoginComponent } from './features/auth/login.component';
import { DashboardComponent } from './features/dashboard/dashboard.component';
import { ProductsComponent } from './features/products/products.component';
import { MovementsComponent } from './features/movements/movements.component';
import { KardexComponent } from './features/kardex/kardex.component';
import { AlertsComponent } from './features/alerts/alerts.component';
import { TransfersComponent } from './features/transfers/transfers.component';
import { PurchasesComponent } from './features/purchases/purchases.component';
import { WarehousesComponent } from './features/warehouses/warehouses.component';
import { SuppliersComponent } from './features/suppliers/suppliers.component';

export const routes: Routes = [
  {
    path: 'login',
    component: LoginComponent
  },
  {
    path: '',
    component: MainLayoutComponent,
    canActivate: [authGuard],
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: 'dashboard', component: DashboardComponent },
      { path: 'products', component: ProductsComponent },
      { path: 'movements', component: MovementsComponent },
      { path: 'kardex', component: KardexComponent },
      { path: 'alerts', component: AlertsComponent },
      { path: 'transfers', component: TransfersComponent },
      { path: 'purchases', component: PurchasesComponent },
      { path: 'warehouses', component: WarehousesComponent },
      { path: 'suppliers', component: SuppliersComponent }
    ]
  },
  {
    path: '**',
    redirectTo: 'dashboard'
  }
];
