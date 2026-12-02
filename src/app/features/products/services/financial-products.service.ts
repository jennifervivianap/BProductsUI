import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { API_CONFIG } from '../../../core/config/api.config';
import { FinancialProduct } from '../../../core/models/financial-product.model';

@Injectable({
  providedIn: 'root',
})
export class FinancialProductsService {
  private readonly productsUrl = `${API_CONFIG.baseUrl}/bp/products`;

  constructor(private readonly http: HttpClient) {}

  getProducts(): Observable<FinancialProduct[]> {
    return this.http
      .get<FinancialProduct[]>(this.productsUrl)
      .pipe(catchError(this.handleError));
  }

  createProduct(product: FinancialProduct): Observable<FinancialProduct> {
    return this.http
      .post<FinancialProduct>(this.productsUrl, product)
      .pipe(catchError(this.handleError));
  }

  updateProduct(product: FinancialProduct): Observable<FinancialProduct> {
    return this.http
      .put<FinancialProduct>(this.productsUrl, product)
      .pipe(catchError(this.handleError));
  }

  deleteProduct(id: string): Observable<string> {
    const params = new HttpParams().set('id', id);
    return this.http
      .delete(this.productsUrl, { params, responseType: 'text' })
      .pipe(catchError(this.handleError));
  }

  verifyProductIdExists(id: string): Observable<boolean> {
    const params = new HttpParams().set('id', id);
    return this.http
      .get<boolean>(`${this.productsUrl}/verification`, { params })
      .pipe(catchError(this.handleError));
  }

  private handleError(error: HttpErrorResponse): Observable<never> {
    let message = 'Ocurrió un error inesperado al comunicarse con el servidor.';

    if (error.error instanceof ErrorEvent) {
      message = `Error de conexión: ${error.error.message}`;
    } else {
      switch (error.status) {
        case 400:
          message =
            typeof error.error === 'string' && error.error
              ? error.error
              : 'Solicitud inválida (400). Verifica los datos enviados.';
          break;
        case 401:
          message = 'No autorizado (401): debes ser el propietario del registro.';
          break;
        case 404:
          message = 'No se encontró el producto solicitado (404).';
          break;
        case 206:
          message = 'Datos incompletos o inválidos (206). Revisa los campos.';
          break;
        case 503:
          message = 'Servicio no disponible (503). Intenta más tarde.';
          break;
        default:
          message = `Error del servidor (${error.status}). Intenta nuevamente.`;
          break;
      }
    }

    return throwError(() => new Error(message, { cause: error }));
  }
}