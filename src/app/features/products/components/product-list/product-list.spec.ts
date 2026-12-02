import { PLATFORM_ID } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Subject, of, throwError } from 'rxjs';
import { FinancialProduct } from '../../../../core/models/financial-product.model';
import { FinancialProductsService } from '../../services/financial-products.service';
import { ProductLocalFallbackService } from '../../services/product-local-fallback.service';
import { ProductListComponent } from './product-list';

describe('ProductListComponent', () => {
  let fixture: ComponentFixture<ProductListComponent>;
  let component: ProductListComponent;
  let requests: Subject<FinancialProduct[]>[];
  let service: { getProducts: jest.Mock };

  beforeEach(async () => {
    requests = [];
    service = {
      getProducts: jest.fn(() => {
        const request = new Subject<FinancialProduct[]>();
        requests.push(request);
        return request;
      }),
    };

    await TestBed.configureTestingModule({
      imports: [ProductListComponent],
      providers: [provideRouter([]), { provide: FinancialProductsService, useValue: service }],
    }).compileComponents();

    jest.spyOn(TestBed.inject(ProductLocalFallbackService), 'getSavedProducts').mockReturnValue([]);
    fixture = TestBed.createComponent(ProductListComponent);
    component = fixture.componentInstance;
  });

  it('navigates to the product form from the add button', () => {
    const router = TestBed.inject(Router);
    const navigate = jest.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    fixture.detectChanges();

    (fixture.nativeElement.querySelector('.toolbar button') as HTMLButtonElement).click();

    expect(navigate).toHaveBeenCalledTimes(1);
    expect(navigate.mock.calls[0][0].toString()).toBe('/products/new');
  });

  it('allows using local data while loading and cancels the request', () => {
    fixture.detectChanges();
    const button = fixture.nativeElement.querySelector('.state-card button') as HTMLButtonElement;
    expect(button.textContent).toContain('Usar datos de respaldo');
    button.click();
    fixture.detectChanges();

    expect(requests[0].observed).toBe(false);
    expect(component.isLoading).toBe(false);
    expect(component.products).toHaveLength(22);
    expect(fixture.nativeElement.querySelector('.fallback-banner').textContent)
      .toContain('datos locales de prueba');
  });

  it('shows an error when the request times out', () => {
    jest.useFakeTimers();
    fixture.detectChanges();
    jest.advanceTimersByTime(10000);
    fixture.detectChanges();

    expect(component.isLoading).toBe(false);
    expect(component.errorMessage).toContain('tardó demasiado');
    expect(component.usingFallbackData).toBe(false);
    expect(requests[0].observed).toBe(false);
    expect(fixture.nativeElement.querySelector('.state-card--error')).not.toBeNull();
    jest.useRealTimers();
  });

  it('retries from fallback and displays the response from the new request', () => {
    fixture.detectChanges();
    (fixture.nativeElement.querySelector('.state-card button') as HTMLButtonElement).click();
    fixture.detectChanges();
    (fixture.nativeElement.querySelector('.fallback-banner button') as HTMLButtonElement).click();

    const product: FinancialProduct = {
      id: 'real',
      name: 'Producto real',
      description: 'Descripción',
      logo: '',
      date_release: '2026-01-01',
      date_revision: '2027-01-01',
    };
    requests[1].next([product]);
    fixture.detectChanges();

    expect(component.usingFallbackData).toBe(false);
    expect(component.products).toEqual([product]);
    expect(fixture.nativeElement.textContent).toContain('Producto real');
  });

  it('shows other service errors and allows use of local data', () => {
    fixture.detectChanges();
    requests[0].error(new Error('Solicitud inválida (400).'));
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Solicitud inválida (400).');
    (fixture.nativeElement.querySelector('.state-card--error .btn-primary') as HTMLButtonElement).click();
    expect(component.usingFallbackData).toBe(true);
  });

  it('cancels the request when destroyed', () => {
    fixture.detectChanges();
    fixture.destroy();
    expect(requests[0].observed).toBe(false);
  });
});

describe('ProductListComponent API fallback', () => {
  it('shows a 503 error and loads local products only when requested', async () => {
    await TestBed.configureTestingModule({
      imports: [ProductListComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    const fallback = TestBed.inject(ProductLocalFallbackService);
    jest.spyOn(fallback, 'getSavedProducts').mockReturnValue([]);
    const http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(ProductListComponent);
    fixture.detectChanges();

    http.expectOne((request) => request.url.endsWith('/bp/products'))
      .flush('Service unavailable', { status: 503, statusText: 'Service Unavailable' });
    fixture.detectChanges();

    expect(fixture.componentInstance.usingFallbackData).toBe(false);
    expect(fixture.nativeElement.textContent).toContain('Servicio no disponible (503)');
    (fixture.nativeElement.querySelector('.state-card--error .btn-primary') as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(fixture.componentInstance.products).toHaveLength(22);
    expect(fixture.componentInstance.products).toEqual(fallback.getAllFallbackProducts());
    expect(fixture.componentInstance.usingFallbackData).toBe(true);
    expect(fixture.componentInstance.errorMessage).toBeNull();
    expect(fixture.nativeElement.querySelector('.results-count').textContent).toContain('22');
    expect(fixture.nativeElement.querySelectorAll('tbody tr')).toHaveLength(5);
    const select = fixture.nativeElement.querySelector('.page-size-select') as HTMLSelectElement;
    expect(Array.from(select.options, (option) => option.textContent?.trim())).toEqual(['5', '10', '20']);
    select.selectedIndex = 2;
    select.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('tbody tr')).toHaveLength(20);
    http.verify();
  });

  it('does not automatically use local data for a 400 response', async () => {
    await TestBed.configureTestingModule({
      imports: [ProductListComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    const http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(ProductListComponent);
    fixture.detectChanges();
    http.expectOne((request) => request.url.endsWith('/bp/products'))
      .flush('Solicitud inválida', { status: 400, statusText: 'Bad Request' });
    fixture.detectChanges();

    expect(fixture.componentInstance.usingFallbackData).toBe(false);
    expect(fixture.nativeElement.textContent).toContain('Solicitud inválida');
    http.verify();
  });

  it('shows an error for a network error reported as status 0', async () => {
    await TestBed.configureTestingModule({
      imports: [ProductListComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    jest.spyOn(TestBed.inject(ProductLocalFallbackService), 'getSavedProducts').mockReturnValue([]);
    const http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(ProductListComponent);
    fixture.detectChanges();
    http.expectOne((request) => request.url.endsWith('/bp/products'))
      .error(new ProgressEvent('error'));
    fixture.detectChanges();

    expect(fixture.componentInstance.usingFallbackData).toBe(false);
    expect(fixture.nativeElement.querySelector('.state-card--error')).not.toBeNull();
    http.verify();
  });

  it('shows the 503 error after retrying from local data until fallback is selected again', async () => {
    await TestBed.configureTestingModule({
      imports: [ProductListComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    jest.spyOn(TestBed.inject(ProductLocalFallbackService), 'getSavedProducts').mockReturnValue([]);
    const http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(ProductListComponent);
    fixture.detectChanges();
    (fixture.nativeElement.querySelector('.state-card button') as HTMLButtonElement).click();
    http.expectOne((request) => request.method === 'GET');
    fixture.detectChanges();

    (fixture.nativeElement.querySelector('.fallback-banner button') as HTMLButtonElement).click();
    http.expectOne((request) => request.method === 'GET')
      .flush('Unavailable', { status: 503, statusText: 'Service Unavailable' });
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Servicio no disponible (503)');
    expect(fixture.nativeElement.querySelector('.fallback-banner')).toBeNull();
    expect(fixture.componentInstance.usingFallbackData).toBe(false);
    (fixture.nativeElement.querySelector('.state-card--error .btn-primary') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(fixture.componentInstance.products).toHaveLength(22);
    expect(fixture.nativeElement.querySelector('.fallback-banner')).not.toBeNull();
    http.verify();
  });

  it('persists a product after a backend failure and restores it on reload', async () => {
    await TestBed.configureTestingModule({
      imports: [ProductListComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    const key = 'b_products_ui_local_fallback_v1';
    const product: FinancialProduct = {
      id: 'local-23',
      name: 'Producto local',
      description: 'Guardado local',
      logo: '',
      date_release: '2026-01-01',
      date_revision: '2027-01-01',
    };
    const http = TestBed.inject(HttpTestingController);
    try {
      localStorage.removeItem(key);
      const fixture = TestBed.createComponent(ProductListComponent);
      fixture.detectChanges();
      http.expectOne((request) => request.method === 'GET')
        .flush('Unavailable', { status: 503, statusText: 'Service Unavailable' });
      fixture.componentInstance.saveProductWithFallback(product);
      http.expectOne((request) => request.method === 'POST')
        .flush('Unavailable', { status: 503, statusText: 'Service Unavailable' });
      expect(JSON.parse(localStorage.getItem(key) || 'null')).toEqual([product]);
      fixture.destroy();

      TestBed.inject(ProductLocalFallbackService).isLocalMode = false;
      const reloaded = TestBed.createComponent(ProductListComponent);
      reloaded.detectChanges();
      http.expectOne((request) => request.method === 'GET')
        .flush('Unavailable', { status: 503, statusText: 'Service Unavailable' });
      reloaded.detectChanges();
      (reloaded.nativeElement.querySelector('.state-card--error .btn-primary') as HTMLButtonElement).click();
      reloaded.detectChanges();
      expect(reloaded.componentInstance.products).toHaveLength(23);
      expect(reloaded.nativeElement.textContent).toContain('Producto local');
      http.verify();
    } finally {
      localStorage.removeItem(key);
    }
  });

  it('reports a storage failure instead of claiming the product was saved', async () => {
    await TestBed.configureTestingModule({
      imports: [ProductListComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    const fallback = TestBed.inject(ProductLocalFallbackService);
    jest.spyOn(fallback, 'getSavedProducts').mockReturnValue([]);
    const storageWrite = jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('Storage unavailable');
    });
    const http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(ProductListComponent);
    fixture.detectChanges();
    http.expectOne((request) => request.method === 'GET')
      .flush('Unavailable', { status: 503, statusText: 'Service Unavailable' });
    fixture.componentInstance.saveProductWithFallback(fallback.seedProducts[0]);
    http.expectOne((request) => request.method === 'POST')
      .flush('Unavailable', { status: 500, statusText: 'Internal Server Error' });
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('No se pudo guardar el producto');
    storageWrite.mockRestore();
    http.verify();
  });
});

describe('ProductListComponent delete', () => {
  const products = [
    { id: 'a1', name: 'Producto A', description: 'Descripción A larga', logo: 'a.png', date_release: '2030-01-01', date_revision: '2031-01-01' },
    { id: 'b2', name: 'Producto B', description: 'Descripción B larga', logo: 'b.png', date_release: '2030-01-01', date_revision: '2031-01-01' },
  ] as FinancialProduct[];
  let service: { getProducts: jest.Mock; deleteProduct: jest.Mock };
  let fallback: ProductLocalFallbackService;
  let component: ProductListComponent;
  let fixture: ComponentFixture<ProductListComponent>;

  beforeEach(async () => {
    localStorage.clear();
    service = { getProducts: jest.fn(() => of(products)), deleteProduct: jest.fn() };
    await TestBed.configureTestingModule({
      imports: [ProductListComponent],
      providers: [provideRouter([]), { provide: FinancialProductsService, useValue: service }],
    }).compileComponents();
    fallback = TestBed.inject(ProductLocalFallbackService);
    fallback.isLocalMode = false;
    fixture = TestBed.createComponent(ProductListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    fallback.isLocalMode = false;
    localStorage.clear();
    jest.restoreAllMocks();
  });

  it('removes the product from the table when the service deletes it', () => {
    service.deleteProduct.mockReturnValue(of('ok'));
    const localDelete = jest.spyOn(fallback, 'deleteLocalProduct');

    component.deleteProduct(products[0]);
    fixture.detectChanges();

    expect(service.deleteProduct).toHaveBeenCalledWith('a1');
    expect(localDelete).not.toHaveBeenCalled();
    expect(component.products.map((p) => p.id)).toEqual(['b2']);
    expect(fixture.nativeElement.querySelectorAll('tbody tr .product-name')).toHaveLength(1);
  });

  it('deletes locally when the service fails', () => {
    service.deleteProduct.mockReturnValue(throwError(() => new Error('503')));
    fallback.saveLocalProduct(products[0]);

    component.deleteProduct(products[0]);

    expect(fallback.getSavedProducts()).toEqual([]);
    expect(component.products.map((p) => p.id)).toEqual(['b2']);
  });

  it('deletes locally without calling the service in local mode', () => {
    fallback.saveLocalProduct(products[0]);
    component.useMockFallback();
    const before = component.products.length;

    component.deleteProduct(products[0]);

    expect(service.deleteProduct).not.toHaveBeenCalled();
    expect(fallback.getSavedProducts()).toEqual([]);
    expect(component.products).toHaveLength(before - 1);
  });

  it('opens the actions menu with Editar and Eliminar and closes it on outside click', () => {
    const el: HTMLElement = fixture.nativeElement;
    (el.querySelector('.menu-trigger') as HTMLButtonElement).click();
    fixture.detectChanges();

    const items = Array.from(el.querySelectorAll('.actions-menu__item')).map((i) => i.textContent?.trim());
    expect(items).toEqual(['Editar', 'Eliminar']);
    expect(el.querySelector('.actions-menu__item')?.getAttribute('href')).toBe('/products/edit/a1');

    document.body.click();
    fixture.detectChanges();
    expect(el.querySelector('.actions-menu')).toBeNull();
  });

  it('asks for confirmation before deleting and allows cancelling', () => {
    const el: HTMLElement = fixture.nativeElement;
    service.deleteProduct.mockReturnValue(of('ok'));
    (el.querySelector('.menu-trigger') as HTMLButtonElement).click();
    fixture.detectChanges();
    (el.querySelector('.actions-menu__item--danger') as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(el.querySelector('.modal')?.textContent).toContain('Producto A');
    (el.querySelector('.modal .btn-secondary') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(el.querySelector('.modal')).toBeNull();
    expect(service.deleteProduct).not.toHaveBeenCalled();

    component.requestDelete(products[0]);
    fixture.detectChanges();
    (el.querySelector('.modal .btn-primary') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(service.deleteProduct).toHaveBeenCalledWith('a1');
    expect(component.products.map((p) => p.id)).toEqual(['b2']);
  });

  it('shows an error and keeps the product when local deletion fails', () => {
    service.deleteProduct.mockReturnValue(throwError(() => new Error('503')));
    jest.spyOn(fallback, 'deleteLocalProduct').mockImplementation(() => {
      throw new Error('storage');
    });

    component.deleteProduct(products[0]);
    fixture.detectChanges();

    expect(component.products).toHaveLength(2);
    expect(fixture.nativeElement.textContent).toContain('No se pudo eliminar el producto');
  });
});

describe('ProductListComponent server rendering', () => {
  it('does not request products during server rendering', async () => {
    const service = { getProducts: jest.fn() };
    await TestBed.configureTestingModule({
      imports: [ProductListComponent],
      providers: [
        provideRouter([]),
        { provide: FinancialProductsService, useValue: service },
        { provide: PLATFORM_ID, useValue: 'server' },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(ProductListComponent);
    fixture.detectChanges();
    expect(service.getProducts).not.toHaveBeenCalled();
    expect(fixture.componentInstance.isLoading).toBe(true);
  });
});
