import { AfterViewInit, Directive, ElementRef, inject, OnDestroy } from '@angular/core';
import { NgControl } from '@angular/forms';
import { Subscription } from 'rxjs';

// Native selects cannot wrap. Repeat the value only when the browser clips it.
@Directive({ selector: 'select[appFullValue]', standalone: true })
export class FullValueDirective implements AfterViewInit, OnDestroy {
  private readonly measure = document.createElement('canvas').getContext('2d');
  private readonly select = inject(ElementRef<HTMLSelectElement>).nativeElement;
  private readonly control = inject(NgControl);
  private readonly hint = document.createElement('small');
  private readonly resize = new ResizeObserver(() => this.refresh());
  private readonly options = new MutationObserver(() => this.schedule());
  private subscription?: Subscription;
  private frame = 0;

  ngAfterViewInit() {
    this.hint.className = 'selection-detail';
    this.hint.setAttribute('aria-hidden', 'true');
    this.hint.hidden = true;
    this.select.after(this.hint);
    this.resize.observe(this.select);
    this.options.observe(this.select, { childList: true, subtree: true, characterData: true });
    this.subscription = this.control.valueChanges?.subscribe(() => this.schedule());
  }

  private schedule() {
    cancelAnimationFrame(this.frame);
    this.frame = requestAnimationFrame(() => this.refresh());
  }

  private refresh() {
    const text = this.select.selectedOptions[0]?.text ?? '';
    const style = getComputedStyle(this.select);
    const available = this.select.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight) - 20;
    const canvas = this.measure;
    if (canvas) canvas.font = style.font;
    const clipped = !!text && available > 0 && (!canvas || canvas.measureText(text).width > available);
    this.hint.hidden = !clipped;
    this.hint.textContent = clipped ? text : '';
  }

  ngOnDestroy() {
    this.subscription?.unsubscribe();
    this.resize.disconnect();
    this.options.disconnect();
    cancelAnimationFrame(this.frame);
    this.hint.remove();
  }
}
