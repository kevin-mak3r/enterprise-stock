import { ChangeDetectionStrategy, Component, HostListener, inject } from '@angular/core';
import { RouterModule, Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../core/services/auth.service';
import { ThemeService } from '../core/services/theme.service';

@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
  selector: 'app-main-layout',
  standalone: true,
  imports: [RouterModule, MatIconModule],
  template: `
    <a class="skip" href="#contenido" (click)="skip($event)">Saltar al contenido</a>
    <div class="shell">
      @if(open){<div class="shade" (click)="close()"></div>}
      <aside id="menu" [class.open]="open" [attr.inert]="small && !open ? '' : null">
        <div class="brand"><mat-icon>inventory_2</mat-icon>EnterpriseStock
          <button class="mobile" aria-label="Cerrar menú" (click)="close()"><mat-icon>close</mat-icon></button>
        </div>
        <nav aria-label="Navegación principal">
          @for (link of links; track link[0]) {
            @if(link[3]){<div class="section">{{link[3]}}</div>}
            <a [routerLink]="'/'+link[0]" routerLinkActive="active" ariaCurrentWhenActive="page"
               (click)="go()"><mat-icon>{{link[1]}}</mat-icon>{{link[2]}}</a>
          }
        </nav>
        <footer><mat-icon>layers</mat-icon> Gestión de inventario</footer>
      </aside>
      <div class="workspace" [attr.inert]="open ? '' : null">
        <header>
          <button id="trigger" class="mobile" aria-label="Abrir menú" aria-controls="menu"
            [attr.aria-expanded]="open" (click)="show()"><mat-icon>menu</mat-icon></button>
          <span class="crumb">Operaciones <mat-icon>chevron_right</mat-icon></span>
          <strong>{{current}}</strong>
          <button class="theme" (click)="themeService.toggleTheme()" aria-label="Modo oscuro"
            [attr.aria-pressed]="themeService.isDarkMode()"><mat-icon>{{themeService.isDarkMode()?'light_mode':'dark_mode'}}</mat-icon></button>
          @if(authService.currentUser(); as user){
            <span class="avatar">{{user.fullName.charAt(0)}}</span>
            <div class="user">{{user.fullName}}<small>{{role(user.roles[0])}}</small></div>
          }
          <button aria-label="Cerrar sesión" title="Cerrar sesión" (click)="authService.logout()"><mat-icon>logout</mat-icon></button>
        </header>
        <main id="contenido" tabindex="-1"><router-outlet/></main>
      </div>
    </div>
  `,
  styleUrl:'./shell.scss'
})
export class MainLayoutComponent {
  authService=inject(AuthService);
  themeService=inject(ThemeService);
  router=inject(Router);
  open=false;
  small=window.innerWidth<=900;
  links=[
    ['dashboard','dashboard','Resumen','Inicio'],
    ['movements','swap_vert','Movimientos','Inventario'],
    ['kardex','receipt_long','Kardex'],
    ['alerts','notifications','Alertas de stock'],
    ['transfers','local_shipping','Transferencias'],
    ['purchases','shopping_cart','Compras','Abastecimiento'],
    ['products','category','Productos'],
    ['warehouses','warehouse','Almacenes'],
    ['suppliers','business','Proveedores']
  ];
  get current(){return this.links.find(l=>this.router.url.split(/[/?]/)[1]===l[0])?.[2];}
  role(name:string){return ({ROLE_MANAGER:'Gerente',ROLE_OPERATOR:'Operador',ROLE_ADMIN:'Administrador'} as Record<string,string>)[name] || 'Usuario';}
  @HostListener('window:resize') resize(){this.small=window.innerWidth<=900;if(!this.small)this.open=false;}
  show(){this.open=true;setTimeout(()=>document.querySelector<HTMLElement>('#menu .active')?.focus());}
  @HostListener('document:keydown.escape') close(){if(this.open){this.open=false;setTimeout(()=>document.getElementById('trigger')?.focus());}}
  skip(event:Event){event.preventDefault();this.go();}
  go(){this.open=false;setTimeout(()=>{const main=document.getElementById('contenido');main?.scrollTo(0,0);main?.focus();});}
}
