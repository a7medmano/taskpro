import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { API_BASE } from './api';

export interface Session { id: number; name: string; email: string }

const KEY = 'taskpro.token';
const WHO = 'taskpro.who';

/**
 * The board is readable by anyone; changing it needs an account. The token lives in localStorage so a
 * reload keeps the session, and the sign-in screen offers the seeded demo account.
 */
@Injectable({ providedIn: 'root' })
export class Auth {
  private http = inject(HttpClient);
  private router = inject(Router);

  readonly token = signal<string | null>(localStorage.getItem(KEY));
  readonly user = signal<Session | null>(readStored());
  readonly signedIn = computed(() => this.token() !== null);

  signin(email: string, password: string) {
    return this.http.post<{ token: string; user: Session }>(`${API_BASE}/auth/signin`, { email, password });
  }

  remember(token: string, user: Session) {
    localStorage.setItem(KEY, token);
    localStorage.setItem(WHO, JSON.stringify(user));
    this.token.set(token);
    this.user.set(user);
  }

  signOut() {
    localStorage.removeItem(KEY);
    localStorage.removeItem(WHO);
    this.token.set(null);
    this.user.set(null);
    this.router.navigate(['/signin']);
  }
}

function readStored(): Session | null {
  const raw = localStorage.getItem(WHO);
  if (!raw) return null;
  try { return JSON.parse(raw) as Session; } catch { return null; }
}
