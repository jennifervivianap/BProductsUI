import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { Component, inject, PLATFORM_ID, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { BANK_FAVICON_DATA_URI } from './core/constants/brand-mark';
import { HeaderComponent } from './features/products/components/header/header';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, HeaderComponent],
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App {
  protected readonly title = signal('b-products-ui');

  private readonly document = inject(DOCUMENT);
  private readonly platformId = inject(PLATFORM_ID);

  constructor() {
    if (isPlatformBrowser(this.platformId)) {
      this.applyBrandFavicon();
    }
  }

  private applyBrandFavicon(): void {
    const iconLink =
      (this.document.querySelector('link[rel="icon"]') as HTMLLinkElement | null) ??
      this.document.createElement('link');

    iconLink.rel = 'icon';
    iconLink.type = 'image/svg+xml';
    iconLink.href = BANK_FAVICON_DATA_URI;

    if (!iconLink.parentNode) {
      this.document.head.appendChild(iconLink);
    }
  }
}