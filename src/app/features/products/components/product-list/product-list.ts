import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { FinancialProduct } from '../../../../core/models/financial-product.model';
import { FinancialProductsService } from '../../services/financial-products.service';

@Component({
  selector: 'app-product-list',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './product-list.html',
  styleUrls: ['./product-list.scss'],
})
export class ProductListComponent implements OnInit {
  products: FinancialProduct[] = [];
  searchTerm = '';
  pageSize = 5;
  readonly pageSizeOptions = [5, 10, 20];

  isLoading = false;
  errorMessage: string | null = null;
  usingFallbackData = false;

  private readonly fallbackProducts: FinancialProduct[] = [
    {
      id: 'crd-vis',
      name: 'Tarjeta Visa Clásica',
      description: 'Tarjeta de crédito para compras diarias con beneficios mensuales',
      logo: 'https://www.visa.com.ec/dam/VCOM/regional/lac/SPA/Default/Pay%20With%20Visa/Tarjetas/visa-classic-400x225.jpg',
      date_release: '2026-01-15',
      date_revision: '2027-01-15',
    },
    {
      id: 'cta-aho',
      name: 'Cuenta de Ahorro Flexible',
      description: 'Cuenta sin costo de mantenimiento y disponibilidad inmediata',
      logo: 'https://cdn-icons-png.flaticon.com/512/2830/2830284.png',
      date_release: '2026-02-01',
      date_revision: '2027-02-01',
    },
    {
      id: 'cdt-plz',
      name: 'Inversión a Plazo Fijo',
      description: 'Rendimiento programado a 12 meses con tasa competitiva',
      logo: 'https://cdn-icons-png.flaticon.com/512/3135/3135706.png',
      date_release: '2026-03-10',
      date_revision: '2027-03-10',
    },
  ];

  constructor(
    private readonly financialProductsService: FinancialProductsService
  ) {}

  ngOnInit(): void {
    this.loadProducts();
  }

  loadProducts(): void {
    this.isLoading = true;
    this.errorMessage = null;
    this.usingFallbackData = false;

    this.financialProductsService.getProducts().subscribe({
      next: (items) => {
        this.products = Array.isArray(items) ? items : [];
        this.isLoading = false;
      },
      error: (err: Error) => {
        this.products = [];
        this.errorMessage =
          err.message || 'No se pudieron cargar los productos financieros.';
        this.isLoading = false;
      },
    });
  }

  useMockFallback(): void {
    this.products = [...this.fallbackProducts];
    this.usingFallbackData = true;
    this.errorMessage = null;
  }

  onSearchChange(value: string): void {
    this.searchTerm = value;
  }

  onPageSizeChange(value: string | number): void {
    const parsed = Number(value);
    if (!Number.isNaN(parsed) && parsed > 0) {
      this.pageSize = parsed;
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
    return this.filteredProducts.slice(0, this.pageSize);
  }

  onImageError(event: Event): void {
    const img = event.target as HTMLImageElement | null;
    if (img) {
      img.style.display = 'none';
    }
  }
}