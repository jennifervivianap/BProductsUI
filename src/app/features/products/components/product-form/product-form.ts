import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, defer, finalize, map, of } from 'rxjs';
import { FinancialProduct } from '../../../../core/models/financial-product.model';
import { FinancialProductsService } from '../../services/financial-products.service';
import { ProductLocalFallbackService } from '../../services/product-local-fallback.service';
import {
  addOneYearIso,
  exactOneYearAfterValidator,
  minTodayDateValidator,
  todayIsoDate,
  uniqueProductIdValidator,
} from './product-form.validators';

@Component({
  selector: 'app-product-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './product-form.html',
  styleUrl: './product-form.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly productsService = inject(FinancialProductsService);
  private readonly localFallbackService = inject(ProductLocalFallbackService);

  readonly isEditMode = signal(false);
  readonly isSubmitting = signal(false);
  readonly submitError = signal<string | null>(null);
  private initialProduct: FinancialProduct | null = null;

  readonly form = this.fb.nonNullable.group({
    id: [
      '',
      {
        validators: [
          Validators.required,
          Validators.minLength(3),
          Validators.maxLength(10),
        ],
        updateOn: 'blur',
      },
    ],
    name: [
      '',
      [Validators.required, Validators.minLength(5), Validators.maxLength(100)],
    ],
    description: [
      '',
      [Validators.required, Validators.minLength(10), Validators.maxLength(200)],
    ],
    logo: ['', [Validators.required]],
    date_release: [todayIsoDate(), [Validators.required, minTodayDateValidator()]],
    date_revision: [
      addOneYearIso(todayIsoDate()),
      [Validators.required, exactOneYearAfterValidator('date_release')],
    ],
  });

  ngOnInit(): void {
    this.setupReleaseRevisionSync();
    this.loadEditProductIfNeeded();
  }

  private formatDate(value: string | Date): string {
    return (value instanceof Date ? value.toISOString() : value).slice(0, 10);
  }

  private setupReleaseRevisionSync(): void {
    this.form.controls.date_release.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((releaseDate) => {
        const computedRevision = addOneYearIso(releaseDate);
        if (computedRevision) {
          this.form.controls.date_revision.setValue(computedRevision, { emitEvent: false });
        }
        this.form.controls.date_revision.updateValueAndValidity();
      });
  }

  private loadEditProductIfNeeded(): void {
    const productId = this.route.snapshot.paramMap.get('id');

    if (!productId) {
      this.isEditMode.set(false);
      this.attachUniqueIdAsyncValidator();
      return;
    }

    this.isEditMode.set(true);
    this.form.controls.id.disable();

    if (this.localFallbackService.isLocalMode) {
      this.loadLocalEditProduct(productId);
      return;
    }

    this.productsService
      .getProducts()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (products) => {
          const found = products.find((item) => item.id === productId);
          if (!found) {
            this.submitError.set('No se encontró el producto solicitado para editar.');
            return;
          }
          this.setEditProduct(found);
        },
        error: () => {
          this.loadLocalEditProduct(productId);
        },
      });
  }

  private loadLocalEditProduct(productId: string): void {
    try {
      const found = this.localFallbackService.getAllFallbackProducts()
        .find((item) => item.id === productId);
      if (!found) {
        this.submitError.set('No se encontró el producto solicitado en los datos locales.');
        return;
      }
      this.localFallbackService.isLocalMode = true;
      this.setEditProduct(found);
    } catch {
      this.submitError.set('No se pudieron leer los productos locales.');
    }
  }

  private setEditProduct(product: FinancialProduct): void {
    this.initialProduct = product;
    const originalRelease = this.formatDate(product.date_release);
    // Un producto existente puede tener una fecha pasada; solo se exige >= hoy si se cambia.
    const minToday = minTodayDateValidator();
    this.form.controls.date_release.setValidators([
      Validators.required,
      (control) => (control.value === originalRelease ? null : minToday(control)),
    ]);
    this.form.patchValue({
      id: product.id,
      name: product.name,
      description: product.description,
      logo: product.logo,
      date_release: originalRelease,
      date_revision: this.formatDate(product.date_revision),
    });
  }

  private attachUniqueIdAsyncValidator(): void {
    const localProducts = () => defer(() => of(this.localFallbackService.getAllFallbackProducts()));
    const checkExists = (id: string) => {
      const products$ = this.localFallbackService.isLocalMode
        ? localProducts()
        : this.productsService.getProducts().pipe(catchError(() => localProducts()));
      return products$.pipe(
        map((list) => list.some((p) => p.id.toLowerCase() === id.toLowerCase())),
      );
    };

    this.form.controls.id.setAsyncValidators(uniqueProductIdValidator(checkExists));
    this.form.controls.id.updateValueAndValidity();
  }

  onReset(): void {
    this.submitError.set(null);
    if (this.isEditMode() && this.initialProduct) {
      this.form.reset({
        id: this.initialProduct.id,
        name: this.initialProduct.name,
        description: this.initialProduct.description,
        logo: this.initialProduct.logo,
        date_release: this.formatDate(this.initialProduct.date_release),
        date_revision: this.formatDate(this.initialProduct.date_revision),
      });
      return;
    }

    const today = todayIsoDate();
    this.form.reset({
      id: '',
      name: '',
      description: '',
      logo: '',
      date_release: today,
      date_revision: addOneYearIso(today),
    });
  }

  onSubmit(): void {
    this.submitError.set(null);

    if (this.form.invalid || this.form.pending || this.isSubmitting()) {
      this.form.markAllAsTouched();
      return;
    }
    if (this.isEditMode() && !this.initialProduct) {
      this.submitError.set('No se pudo cargar el producto para editar.');
      return;
    }

    const raw = this.form.getRawValue();
    const payload: FinancialProduct = {
      id: raw.id.trim(),
      name: raw.name.trim(),
      description: raw.description.trim(),
      logo: raw.logo.trim(),
      date_release: raw.date_release,
      date_revision: raw.date_revision,
    };

    this.isSubmitting.set(true);

    if (this.localFallbackService.isLocalMode) {
      this.saveLocally(payload);
      this.isSubmitting.set(false);
      return;
    }

    const request$ = this.isEditMode()
      ? this.productsService.updateProduct(payload)
      : this.productsService.createProduct(payload);

    request$
      .pipe(
        finalize(() => this.isSubmitting.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          void this.router.navigate(['/']);
        },
        error: () => {
          this.saveLocally(payload);
        },
      });
  }

  private saveLocally(product: FinancialProduct): void {
    try {
      if (
        !this.isEditMode() &&
        this.localFallbackService.getAllFallbackProducts().some(
          (item) => item.id.toLowerCase() === product.id.toLowerCase(),
        )
      ) {
        this.form.controls.id.setErrors({ idExists: true });
        this.form.controls.id.markAsTouched();
        return;
      }
      this.localFallbackService.saveLocalProduct(product);
      this.localFallbackService.isLocalMode = true;
    } catch {
      this.submitError.set('No se pudo guardar el producto en el almacenamiento local.');
      return;
    }
    void this.router.navigate(['/']);
  }

  showError(controlName: keyof typeof this.form.controls): boolean {
    const ctrl = this.form.controls[controlName];
    return ctrl.invalid && (ctrl.dirty || ctrl.touched);
  }
}