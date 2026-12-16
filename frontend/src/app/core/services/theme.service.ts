import { Injectable, signal, effect } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class ThemeService {
  private readonly THEME_KEY = 'enterprisestock_theme';
  isDarkMode = signal<boolean>(localStorage.getItem(this.THEME_KEY) === 'dark');

  constructor() {
    effect(() => {
      const dark = this.isDarkMode();
      if (dark) {
        document.body.classList.add('dark-theme');
        document.body.classList.remove('light-theme');
        localStorage.setItem(this.THEME_KEY, 'dark');
      } else {
        document.body.classList.remove('dark-theme');
        document.body.classList.add('light-theme');
        localStorage.setItem(this.THEME_KEY, 'light');
      }
    });
  }

  toggleTheme(): void {
    this.isDarkMode.update(prev => !prev);
  }
}
