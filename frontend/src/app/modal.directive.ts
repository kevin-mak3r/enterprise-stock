import { AfterViewInit, Directive, ElementRef, inject, OnDestroy } from '@angular/core';

@Directive({selector:'dialog[appModal]', standalone:true})
export class ModalDirective implements AfterViewInit, OnDestroy {
  private dialog: HTMLDialogElement = inject(ElementRef<HTMLDialogElement>).nativeElement;
  private opener = document.activeElement as HTMLElement | null;
  ngAfterViewInit() {
    this.dialog.showModal();
    this.dialog.querySelector<HTMLElement>('input:not([disabled]),select:not([disabled])')?.focus();
  }
  ngOnDestroy() {
    this.dialog.close();
    this.opener?.focus();
  }
}
