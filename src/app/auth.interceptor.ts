import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { Auth } from './auth';

/**
 * Sends the signed-in account's token with every request. A 401 on a change means the session is gone:
 * the board opens the sign-in screen instead of silently dropping the edit.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(Auth);
  const router = inject(Router);
  const token = auth.token();
  const sent = token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;

  return next(sent).pipe(
    catchError((err: unknown) => {
      if (err instanceof HttpErrorResponse && err.status === 401 && req.method !== 'GET') {
        auth.signOut();
        void router.navigate(['/signin'], { queryParams: { next: router.url } });
      }
      return throwError(() => err);
    })
  );
};
