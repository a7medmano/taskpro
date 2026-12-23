import { HttpInterceptorFn } from '@angular/common/http';
import { from, switchMap } from 'rxjs';
import { API_BASE } from './api';

/**
 * The API only accepts a change that carries the token it signed, so every write first asks for
 * one. Reads need nothing. The token is cached until shortly before it expires.
 */
let cached: { token: string; expiresAt: number } | null = null;
let pending: Promise<string> | null = null;

async function fetchToken(): Promise<string> {
  const now = Date.now();
  if (cached && cached.expiresAt - 60_000 > now) return cached.token;
  if (pending) return pending;

  pending = (async () => {
    const res = await fetch(`${API_BASE}/session`, { method: 'POST' });
    if (!res.ok) throw new Error(`Could not start a board session (${res.status})`);
    const body = (await res.json()) as { token: string; expiresAt: string };
    cached = { token: body.token, expiresAt: new Date(body.expiresAt).getTime() };
    return body.token;
  })().finally(() => { pending = null; });

  return pending;
}

export const sessionInterceptor: HttpInterceptorFn = (req, next) => {
  const method = req.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return next(req);
  if (req.url.endsWith('/session')) return next(req);

  return from(fetchToken()).pipe(
    switchMap(token => next(req.clone({ setHeaders: { 'X-TaskPro-Session': token } })))
  );
};
