import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { NotificationService } from '../services/notification.service';

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const notify = inject(NotificationService);

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      let errorMessage = 'Ocurrió un error en el servidor';

      if (error.status === 401 && !req.url.endsWith('/auth/login')) {
        authService.logout();
        errorMessage = 'La sesión ha caducado';
      } else if (error.error && error.error.message) {
        errorMessage = error.error.message;
      } else if (error.status === 401) {
        errorMessage = 'Sesión expirada o credenciales inválidas';
        authService.logout();
      } else if (error.status === 403) {
        errorMessage = 'No cuenta con permisos para realizar esta acción';
      } else if (error.status === 409) {
        errorMessage = error.error?.message || 'Conflicto de stock o regla de negocio';
      } else if (error.status === 0) {
        errorMessage = 'No se pudo conectar con el servidor backend. Verifique que Spring Boot esté en ejecución en el puerto 8085.';
      }

      notify.error(errorMessage);
      return throwError(() => error);
    })
  );
};
