import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap } from '@angular/router';
import { of, throwError } from 'rxjs';
import { ProductListComponent } from '../product-list/product-list';
import { FinancialProductsService } from '../../services/financial-products.service';
import { ProductLocalFallbackService } from '../../services/product-local-fallback.service';
import { ProductFormComponent } from './product-form';
import { addOneYearIso, todayIsoDate } from './product-form.validators';

describe('ProductFormComponent local fallback', () => {
  const storageKey = 'b_products_ui_local_fallback_v1';
  const route = { snapshot: { paramMap: convertToParamMap({}) } };
  let service: {
    getProducts: jest.Mock;
    createProduct: jest.Mock;
    updateProduct: jest.Mock;
  };
  let navigate: jest.Mock;

  beforeEach(async () => {
    localStorage.removeItem(storageKey);
    route.snapshot.paramMap = convertToParamMap({});
    service = {
      getProducts: jest.fn().mockReturnValue(of([])),
      createProduct: jest.fn(),
      updateProduct: jest.fn(),
    };
    navigate = jest.fn().mockResolvedValue(true);
    await TestBed.configureTestingModule({
      imports: [ProductFormComponent, ProductListComponent],
      providers: [
        { provide: FinancialProductsService, useValue: service },
        { provide: ActivatedRoute, useValue: route },
        { provide: Router, useValue: { navigate } },
      ],
    }).compileComponents();
  });

  afterEach(() => {
    localStorage.removeItem(storageKey);
    jest.restoreAllMocks();
  });

  function product(id = 'new-01') {
    const release = todayIsoDate();
    return {
      id,
      name: 'Producto nuevo',
      description: 'Descripción del producto nuevo',
      logo: 'logo.png',
      date_release: release,
      date_revision: addOneYearIso(release),
    };
  }

  it('saves after a failed create and shows it in the local list', () => {
    service.createProduct.mockReturnValue(throwError(() => new Error('503')));
    const fixture = TestBed.createComponent(ProductFormComponent);
    fixture.detectChanges();
    const item = product();
    fixture.componentInstance.form.patchValue(item);
    fixture.componentInstance.onSubmit();

    const fallback = TestBed.inject(ProductLocalFallbackService);
    expect(fallback.getSavedProducts()).toEqual([item]);
    expect(navigate).toHaveBeenCalledWith(['/']);
    const list = TestBed.createComponent(ProductListComponent);
    list.detectChanges();
    expect(list.nativeElement.textContent).toContain(item.name);
    expect(list.componentInstance.usingFallbackData).toBe(true);
  });

  it('edits a local product without making a remote request', () => {
    const fallback = TestBed.inject(ProductLocalFallbackService);
    fallback.isLocalMode = true;
    fallback.saveLocalProduct(product());
    route.snapshot.paramMap = convertToParamMap({ id: 'new-01' });
    const fixture = TestBed.createComponent(ProductFormComponent);
    fixture.detectChanges();
    fixture.componentInstance.form.controls.name.setValue('Producto editado');
    fixture.componentInstance.onSubmit();

    expect(service.getProducts).not.toHaveBeenCalled();
    expect(service.updateProduct).not.toHaveBeenCalled();
    expect(fallback.getSavedProducts()[0].name).toBe('Producto editado');
    expect(navigate).toHaveBeenCalledWith(['/']);
  });

  it('loads a product with a past release date, disables the id and updates it on the service', () => {
    const item = { ...product('old-01'), date_release: '2020-01-10', date_revision: '2021-01-10' };
    service.getProducts.mockReturnValue(of([item]));
    service.updateProduct.mockReturnValue(of(item));
    route.snapshot.paramMap = convertToParamMap({ id: item.id });
    const fixture = TestBed.createComponent(ProductFormComponent);
    fixture.detectChanges();
    const form = fixture.componentInstance.form;

    expect(form.controls.id.disabled).toBe(true);
    expect(form.controls.id.value).toBe('old-01');
    expect(form.valid).toBe(true);

    form.controls.name.setValue('Producto editado');
    fixture.componentInstance.onSubmit();

    expect(service.createProduct).not.toHaveBeenCalled();
    expect(service.updateProduct).toHaveBeenCalledWith({ ...item, name: 'Producto editado' });
    expect(navigate).toHaveBeenCalledWith(['/']);
  });

  it('still validates the edit form and rejects a changed past release date', () => {
    const item = { ...product('old-02'), date_release: '2020-01-10', date_revision: '2021-01-10' };
    service.getProducts.mockReturnValue(of([item]));
    route.snapshot.paramMap = convertToParamMap({ id: item.id });
    const fixture = TestBed.createComponent(ProductFormComponent);
    fixture.detectChanges();
    const form = fixture.componentInstance.form;

    form.controls.name.setValue('abc');
    form.controls.date_release.setValue('2020-02-10');

    expect(form.controls.name.hasError('minlength')).toBe(true);
    expect(form.controls.date_release.hasError('minToday')).toBe(true);
    fixture.componentInstance.onSubmit();
    expect(service.updateProduct).not.toHaveBeenCalled();
  });

  it('shows an error when the product to edit does not exist', () => {
    service.getProducts.mockReturnValue(of([]));
    route.snapshot.paramMap = convertToParamMap({ id: 'nope' });
    const fixture = TestBed.createComponent(ProductFormComponent);
    fixture.detectChanges();

    expect(fixture.componentInstance.submitError()).toContain('No se encontró');
  });

  it('creates a product directly in local mode', () => {
    const fallback = TestBed.inject(ProductLocalFallbackService);
    fallback.isLocalMode = true;
    const fixture = TestBed.createComponent(ProductFormComponent);
    fixture.detectChanges();
    fixture.componentInstance.form.patchValue(product());
    fixture.componentInstance.onSubmit();

    expect(service.getProducts).not.toHaveBeenCalled();
    expect(service.createProduct).not.toHaveBeenCalled();
    expect(fallback.getSavedProducts()).toEqual([product()]);
    expect(navigate).toHaveBeenCalledWith(['/']);
  });

  it('loads a local product when the edit request fails', () => {
    const fallback = TestBed.inject(ProductLocalFallbackService);
    fallback.saveLocalProduct(product());
    route.snapshot.paramMap = convertToParamMap({ id: 'new-01' });
    service.getProducts.mockReturnValue(throwError(() => new Error('503')));
    const fixture = TestBed.createComponent(ProductFormComponent);
    fixture.detectChanges();

    expect(fixture.componentInstance.form.controls.name.value).toBe('Producto nuevo');
    expect(fallback.isLocalMode).toBe(true);
  });

  it('stores an edit locally when the update request fails', () => {
    const item = product();
    service.getProducts.mockReturnValue(of([item]));
    service.updateProduct.mockReturnValue(throwError(() => new Error('503')));
    route.snapshot.paramMap = convertToParamMap({ id: item.id });
    const fixture = TestBed.createComponent(ProductFormComponent);
    fixture.detectChanges();
    fixture.componentInstance.form.controls.name.setValue('Producto editado');
    fixture.componentInstance.onSubmit();

    expect(TestBed.inject(ProductLocalFallbackService).getSavedProducts()[0].name)
      .toBe('Producto editado');
    expect(navigate).toHaveBeenCalledWith(['/']);
  });

  it('does not navigate when local storage fails', () => {
    const fallback = TestBed.inject(ProductLocalFallbackService);
    fallback.isLocalMode = true;
    jest.spyOn(fallback, 'saveLocalProduct').mockImplementation(() => {
      throw new Error('Storage unavailable');
    });
    const fixture = TestBed.createComponent(ProductFormComponent);
    fixture.detectChanges();
    fixture.componentInstance.form.patchValue(product());
    fixture.componentInstance.onSubmit();

    expect(fixture.componentInstance.submitError()).toContain('No se pudo guardar');
    expect(navigate).not.toHaveBeenCalled();
  });

  it('rejects duplicate IDs in local mode', () => {
    const fallback = TestBed.inject(ProductLocalFallbackService);
    fallback.isLocalMode = true;
    fallback.saveLocalProduct(product());
    const fixture = TestBed.createComponent(ProductFormComponent);
    fixture.detectChanges();
    fixture.componentInstance.form.patchValue(product('NEW-01'));
    fixture.componentInstance.onSubmit();

    expect(fixture.componentInstance.form.controls.id.hasError('idExists')).toBe(true);
    expect(fallback.getSavedProducts()).toEqual([product()]);
    expect(navigate).not.toHaveBeenCalled();
  });

  it('does not overwrite a local product if the remote create fails', () => {
    const fallback = TestBed.inject(ProductLocalFallbackService);
    fallback.saveLocalProduct(product());
    service.createProduct.mockReturnValue(throwError(() => new Error('503')));
    const fixture = TestBed.createComponent(ProductFormComponent);
    fixture.detectChanges();
    fixture.componentInstance.form.patchValue(product('NEW-01'));
    fixture.componentInstance.onSubmit();

    expect(fixture.componentInstance.form.controls.id.hasError('idExists')).toBe(true);
    expect(fallback.getSavedProducts()).toEqual([product()]);
    expect(navigate).not.toHaveBeenCalled();
  });

  it('keeps successful remote saves remote', () => {
    const item = product();
    service.createProduct.mockReturnValue(of(item));
    const fixture = TestBed.createComponent(ProductFormComponent);
    fixture.detectChanges();
    fixture.componentInstance.form.patchValue(item);
    fixture.componentInstance.onSubmit();

    expect(TestBed.inject(ProductLocalFallbackService).getSavedProducts()).toEqual([]);
    expect(TestBed.inject(ProductLocalFallbackService).isLocalMode).toBe(false);
    expect(navigate).toHaveBeenCalledWith(['/']);
  });
});
