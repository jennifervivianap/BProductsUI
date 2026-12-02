import { ChangeDetectorRef, Component, HostListener, Inject, OnDestroy, OnInit, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Subscription, TimeoutError, timeout } from 'rxjs';
import { FinancialProduct } from '../../../../core/models/financial-product.model';
import { FinancialProductsService } from '../../services/financial-products.service';
import { ProductLocalFallbackService } from '../../services/product-local-fallback.service';

@Component({
  selector: 'app-product-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './product-list.html',
  styleUrls: ['./product-list.scss'],
})
export class ProductListComponent implements OnInit, OnDestroy {
  products: FinancialProduct[] = [];
  searchTerm = '';
  currentPage = 1;
  pageSize = 5;
  readonly pageSizeOptions: readonly number[] = [5, 10, 20];

  isLoading = true;
  errorMessage: string | null = null;
  usingFallbackData = false;
  deleteError: string | null = null;
  openMenuId: string | null = null;
  menuPosition = { top: 0, right: 0 };
  productToDelete: FinancialProduct | null = null;

  private loadSubscription?: Subscription;

  constructor(
    private readonly financialProductsService: FinancialProductsService,
    private readonly localFallbackService: ProductLocalFallbackService,
    private readonly changeDetector: ChangeDetectorRef,
    @Inject(PLATFORM_ID) private readonly platformId: object
  ) {}

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      if (this.localFallbackService.isLocalMode) {
        this.useMockFallback();
      } else {
        this.loadProducts();
      }
    }
  }

  ngOnDestroy(): void {
    this.loadSubscription?.unsubscribe();
  }

  loadProducts(): void {
    this.loadSubscription?.unsubscribe();
    this.isLoading = true;
    this.errorMessage = null;
    this.usingFallbackData = false;
    this.localFallbackService.isLocalMode = false;
    this.currentPage = 1;

    this.loadSubscription = this.financialProductsService
      .getProducts()
      .pipe(timeout(10000))
      .subscribe({
        next: (items) => {
          this.products = Array.isArray(items) ? items : [];
          this.isLoading = false;
          this.changeDetector.markForCheck();
        },
        error: (err: Error) => {
          this.products = [];
          this.errorMessage =
            err instanceof TimeoutError
              ? 'El servicio tardó demasiado en responder. Intenta nuevamente.'
              : err.message || 'No se pudieron cargar los productos financieros.';
          this.isLoading = false;
          this.changeDetector.markForCheck();
        },
      });
  }

  useMockFallback(): void {
    this.loadSubscription?.unsubscribe();
    this.isLoading = false;
    try {
      this.products = this.localFallbackService.getAllFallbackProducts();
      this.localFallbackService.isLocalMode = true;
      this.usingFallbackData = true;
      this.errorMessage = null;
    } catch {
      this.usingFallbackData = false;
      this.errorMessage = 'No se pudieron leer los productos locales.';
    }
    this.currentPage = 1;
    this.changeDetector.markForCheck();
  }

  saveProductWithFallback(product: FinancialProduct): void {
    this.financialProductsService.createProduct(product).subscribe({
      next: (created) => {
        this.products = [created, ...this.products];
        this.currentPage = 1;
        this.changeDetector.markForCheck();
      },
      error: () => {
        try {
          this.localFallbackService.saveLocalProduct(product);
          this.useMockFallback();
        } catch {
          this.errorMessage = 'No se pudo guardar el producto en el almacenamiento local.';
          this.changeDetector.markForCheck();
        }
      },
    });
  }

  toggleMenu(product: FinancialProduct, event: Event): void {
    event.stopPropagation();
    if (this.openMenuId === product.id) {
      this.closeMenu();
      return;
    }
    const trigger = event.currentTarget as HTMLElement;
    const rect = trigger.getBoundingClientRect();
    this.menuPosition = { top: rect.bottom + 4, right: window.innerWidth - rect.right };
    this.openMenuId = product.id;
  }

  @HostListener('document:click')
  @HostListener('document:keydown.escape')
  closeMenu(): void {
    if (this.openMenuId !== null) {
      this.openMenuId = null;
      this.changeDetector.markForCheck();
    }
  }

  requestDelete(product: FinancialProduct): void {
    this.closeMenu();
    this.deleteError = null;
    this.productToDelete = product;
    this.changeDetector.markForCheck();
  }

  cancelDelete(): void {
    this.productToDelete = null;
    this.changeDetector.markForCheck();
  }

  confirmDelete(): void {
    const product = this.productToDelete;
    this.productToDelete = null;
    if (product) {
      this.deleteProduct(product);
    }
  }

  deleteProduct(product: FinancialProduct): void {
    this.deleteError = null;

    if (this.localFallbackService.isLocalMode) {
      this.deleteLocally(product.id);
      return;
    }

    this.financialProductsService.deleteProduct(product.id).subscribe({
      next: () => {
        this.removeFromView(product.id);
      },
      error: () => {
        this.deleteLocally(product.id);
      },
    });
  }

  private deleteLocally(id: string): void {
    try {
      this.localFallbackService.deleteLocalProduct(id);
      this.removeFromView(id);
    } catch {
      this.deleteError = 'No se pudo eliminar el producto del almacenamiento local.';
      this.changeDetector.markForCheck();
    }
  }

  private removeFromView(id: string): void {
    this.products = this.products.filter((item) => item.id !== id);
    this.currentPage = this.safeCurrentPage;
    this.changeDetector.markForCheck();
  }

  onSearchChange(value: string): void {
    this.searchTerm = value;
    this.currentPage = 1;
  }

  onPageSizeChange(value: string | number): void {
    const parsed = Number(value);
    if (this.pageSizeOptions.includes(parsed)) {
      this.pageSize = parsed;
      this.currentPage = 1;
    }
  }

  get totalPages(): number {
    if (this.filteredProducts.length === 0) {
      return 1;
    }
    return Math.ceil(this.filteredProducts.length / this.pageSize);
  }

  get safeCurrentPage(): number {
    return Math.min(Math.max(this.currentPage, 1), this.totalPages);
  }

  get canGoPrevious(): boolean {
    return this.safeCurrentPage > 1;
  }

  get canGoNext(): boolean {
    return this.safeCurrentPage < this.totalPages;
  }

  previousPage(): void {
    if (this.canGoPrevious) {
      this.currentPage = this.safeCurrentPage - 1;
    }
  }

  nextPage(): void {
    if (this.canGoNext) {
      this.currentPage = this.safeCurrentPage + 1;
    }
  }

  get filteredProducts(): FinancialProduct[] {
    const query = this.searchTerm.trim().toLowerCase();
    if (!query) {
      return this.products;
    }

    return this.products.filter((product) => {
      const idMatch = product.id.toLowerCase().includes(query);
      const nameMatch = product.name.toLowerCase().includes(query);
      const descMatch = product.description.toLowerCase().includes(query);
      return idMatch || nameMatch || descMatch;
    });
  }

  get visibleProducts(): FinancialProduct[] {
    const startIndex = (this.safeCurrentPage - 1) * this.pageSize;
    return this.filteredProducts.slice(startIndex, startIndex + this.pageSize);
  }

  onImageError(event: Event): void {
    const img = event.target as HTMLImageElement | null;
    if (img) {
      img.style.display = 'none';
    }
  }
}