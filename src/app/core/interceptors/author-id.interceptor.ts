import { Injectable } from '@angular/core';
import {
  HttpEvent,
  HttpHandler,
  HttpInterceptor,
  HttpRequest,
} from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_CONFIG } from '../config/api.config';

@Injectable()
export class AuthorIdInterceptor implements HttpInterceptor {
  intercept(
    req: HttpRequest<unknown>,
    next: HttpHandler
  ): Observable<HttpEvent<unknown>> {
    if (!req.url.startsWith(API_CONFIG.baseUrl)) {
      return next.handle(req);
    }

    const clonedRequest = req.clone({
      setHeaders: {
        authorId: API_CONFIG.authorId,
      },
    });

    return next.handle(clonedRequest);
  }
}