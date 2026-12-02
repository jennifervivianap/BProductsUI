import { Routes } from '@angular/router';
import { ProductListComponent } from './features/products/components/product-list/product-list';

export const routes: Routes = [
  { path: '', component: ProductListComponent },
  {
    path: 'products/new',
    loadComponent: () =>
      import('./features/products/components/product-form/product-form').then(
        (m) => m.ProductFormComponent,
      ),
  },
  {
    path: 'products/edit/:id',
    loadComponent: () =>
      import('./features/products/components/product-form/product-form').then(
        (m) => m.ProductFormComponent,
      ),
  },
  { path: '**', redirectTo: '' },
];