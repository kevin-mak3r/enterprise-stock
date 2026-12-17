import '@angular/compiler';
import { createEnvironmentInjector, EnvironmentInjector, runInInjectionContext } from '@angular/core';
import { HttpClient, HttpRequest, HttpResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from '../src/app/core/services/auth.service';
import { jwtInterceptor } from '../src/app/core/interceptors/jwt.interceptor';
import { environment } from '../src/environments/environment';

const navigate = vi.fn();
const post = vi.fn();
let auth: AuthService;
let injector: EnvironmentInjector;

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  sessionStorage.clear();
  injector = createEnvironmentInjector([
    { provide: Router, useValue: { navigate } },
    { provide: HttpClient, useValue: { post } },
    { provide: AuthService, useFactory: () => new AuthService() }
  ], null as unknown as EnvironmentInjector);
  auth = injector.get(AuthService);
});

describe('Sesiones del ERP', () => {
  it('no acepta una sesión ausente', () => expect(auth.isAuthenticated()).toBe(false));

  it.each(['broken', 'a.eyJleHAiOjB9.z'])('descarta el token inválido %s', token => {
    auth.token.set(token);
    expect(auth.isAuthenticated()).toBe(false);
    expect(auth.token()).toBeNull();
    expect(navigate).toHaveBeenCalledWith(['/login']);
  });

  it('conserva el perfil en la pestaña y lo elimina al salir', () => {
    post.mockReturnValue(of({success:true, data:{username:'demo',token:'test',roles:['ROLE_OPERATOR']}}));
    auth.login({username:'demo',password:'fixture'}).subscribe();
    expect(auth.hasRole('ROLE_OPERATOR')).toBe(true);
    expect(auth.hasRole('ROLE_ADMIN')).toBe(false);
    expect(localStorage.length).toBe(0);
    auth.logout();
    expect(sessionStorage.length).toBe(0);
    expect(auth.currentUser()).toBeNull();
  });

  it.each([
    [environment.apiUrl+'/products', true],
    [environment.apiUrl+'/auth/login', false],
    ['https://example.invalid/api/v1/products', false],
    [environment.apiUrl+'-other/products', false]
  ])('limita Authorization en %s', (url, allowed) => {
    auth.token.set('a.'+btoa(JSON.stringify({exp:Math.floor(Date.now()/1000)+60}))+'.z');
    const next = vi.fn((_req: HttpRequest<unknown>) => of(new HttpResponse()));
    runInInjectionContext(injector, () => jwtInterceptor(new HttpRequest('GET', url),next));
    expect(next.mock.calls[0][0].headers.has('Authorization')).toBe(allowed);
  });
});
