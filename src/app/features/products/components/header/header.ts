import { Component, inject } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { BANK_MARK_SVG } from '../../../../core/constants/brand-mark';

@Component({
  selector: 'app-header',
  standalone: true,
  templateUrl: './header.html',
  styleUrl: './header.scss',
})
export class HeaderComponent {
  private readonly sanitizer = inject(DomSanitizer);
  protected readonly brandMarkHtml: SafeHtml = this.sanitizer.bypassSecurityTrustHtml(BANK_MARK_SVG);
}