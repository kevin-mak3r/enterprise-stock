import { environment } from '../../../environments/environment';
import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service';

export const jwtInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const token = authService.token();

  const target = new URL(req.url, location.origin);
  const api = new URL(environment.apiUrl, location.origin);
  if (token && target.origin === api.origin && target.pathname.startsWith(api.pathname + '/') &&
      target.pathname !== api.pathname + '/auth/login' && authService.isAuthenticated()) {
    req = req.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`
      }
    });
  }

  return next(req);
};
