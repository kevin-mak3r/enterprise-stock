import '@angular/compiler';
import { createEnvironmentInjector, ElementRef, EnvironmentInjector, runInInjectionContext } from '@angular/core';
import { FormControl, NgControl } from '@angular/forms';
import { expect, it, vi } from 'vitest';
import { FullValueDirective } from '../src/app/full-value.directive';

it('reveals a clipped selection, hides it when space returns and cleans up', () => {
  let resize = () => {};
  const disconnect = vi.fn();
  vi.stubGlobal('ResizeObserver', class {
    constructor(callback: () => void) { resize = callback; }
    observe() {}
    disconnect = disconnect;
  });
  const select = document.createElement('select');
  const parent = document.createElement('div');
  parent.append(select);
  select.style.padding = '4px';
  select.add(new Option('Producto de nombre extenso'));
  let width = 120;
  Object.defineProperty(select, 'clientWidth', { get: () => width });
  const injector = createEnvironmentInjector([
    { provide: ElementRef, useValue: new ElementRef(select) },
    { provide: NgControl, useValue: new FormControl('') }
  ], null as unknown as EnvironmentInjector);
  try {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      measureText: () => ({ width: 200 })
    } as unknown as CanvasRenderingContext2D);
    const directive = runInInjectionContext(injector, () => new FullValueDirective());
    directive.ngAfterViewInit();
    resize();
    const hint = parent.querySelector('small')!;
    expect(hint.hidden).toBe(false);
    expect(hint.textContent).toBe(select.options[0].text);
    width = 400;
    resize();
    expect(hint.hidden).toBe(true);
    directive.ngOnDestroy();
    expect(disconnect).toHaveBeenCalled();
    expect(parent.children.length).toBe(1);
  } finally {
    injector.destroy();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  }
});
