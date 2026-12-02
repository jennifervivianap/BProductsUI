import { TestBed } from '@angular/core/testing';
import { FinancialProduct } from '../../../core/models/financial-product.model';
import { ProductLocalFallbackService } from './product-local-fallback.service';

const KEY = 'b_products_ui_local_fallback_v1';

const product = (id: string): FinancialProduct => ({
  id,
  name: `Producto ${id}`,
  description: 'Descripción de prueba',
  logo: 'logo.png',
  date_release: '2030-01-01',
  date_revision: '2031-01-01',
});

describe('ProductLocalFallbackService deleteLocalProduct', () => {
  let service: ProductLocalFallbackService;

  beforeEach(() => {
    localStorage.clear();
    service = TestBed.inject(ProductLocalFallbackService);
  });

  afterEach(() => {
    jest.restoreAllMocks();
    localStorage.clear();
  });

  it('removes only the product with the given id from storage', () => {
    service.saveLocalProduct(product('a1'));
    service.saveLocalProduct(product('b2'));

    const result = service.deleteLocalProduct('a1');

    expect(result.map((p) => p.id)).toEqual(['b2']);
    expect(JSON.parse(localStorage.getItem(KEY) as string)).toEqual([product('b2')]);
  });

  it('keeps storage unchanged when the id does not exist', () => {
    service.saveLocalProduct(product('a1'));

    expect(service.deleteLocalProduct('zzz')).toEqual([product('a1')]);
  });

  it('works with empty storage', () => {
    expect(service.deleteLocalProduct('a1')).toEqual([]);
  });

  it('throws when the stored data has an invalid format', () => {
    localStorage.setItem(KEY, '{"not":"array"}');

    expect(() => service.deleteLocalProduct('a1')).toThrow();
  });

  it('throws when storage cannot be written', () => {
    service.saveLocalProduct(product('a1'));
    jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota');
    });

    expect(() => service.deleteLocalProduct('a1')).toThrow('quota');
  });
});
