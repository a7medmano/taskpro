import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Auth } from '../auth';

@Component({
  selector: 'signin',
  imports: [FormsModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main id="main" class="grid min-h-[100vh] min-h-[100dvh] place-items-center bg-[linear-gradient(180deg,#1a2a8c,#10186a)] px-4 py-10">
      <section class="w-full max-w-[420px] rounded-sm border border-[#d6dbf0] bg-[#f7f8fc] p-7 shadow-[0_18px_50px_rgba(9,14,52,.45)]">
        <p class="m-0 mb-1 text-micro font-bold uppercase tracking-[.14em] text-[#4a63ff]">TaskPro</p>
        <h1 class="m-0 mb-1 font-display text-[24px] font-extrabold tracking-[-.02em] text-[#101440]">Sign in to change the board</h1>
        <p class="m-0 mb-5 text-sm leading-[1.5] text-[#39406b]">Anyone can read the board. Creating, moving or deleting a card needs an account.</p>

        <div class="mb-5 rounded-sm border border-dashed border-[rgba(74,99,255,.45)] bg-[#eef1ff] p-3 text-xs leading-[1.5] text-[#101440]">
          <strong class="block text-[13px]">Demo account</strong>
          demo&#64;taskpro.dev &middot; TaskPro123
          <button type="button" class="mt-2 block cursor-pointer rounded-sm border border-acc bg-transparent px-2 py-[4px] text-xs font-semibold text-acc"
            (click)="useDemo()">Fill it in</button>
        </div>

        <form (ngSubmit)="submit()" class="flex flex-col gap-3">
          <label class="text-xs font-bold uppercase tracking-[.1em] text-[#39406b]" for="email">Email</label>
          <input id="email" name="email" type="email" autocomplete="username" [(ngModel)]="email" required
            class="rounded-sm border border-[#c9d0ea] bg-white px-3 py-[10px] text-sm text-[#101440] outline-none focus:border-[#4a63ff]" />
          <label class="text-xs font-bold uppercase tracking-[.1em] text-[#39406b]" for="password">Password</label>
          <input id="password" name="password" type="password" autocomplete="current-password" [(ngModel)]="password" required
            class="rounded-sm border border-[#c9d0ea] bg-white px-3 py-[10px] text-sm text-[#101440] outline-none focus:border-[#4a63ff]" />

          @if (error()) {
            <p class="m-0 rounded-sm border border-[rgba(255,92,138,.5)] bg-[rgba(255,92,138,.12)] px-3 py-2 text-sm text-[#ff5c8a]" role="alert">{{ error() }}</p>
          }

          <button type="submit" [disabled]="busy()"
            class="mt-1 rounded-sm bg-[linear-gradient(135deg,#4a63ff,#2f6bff)] px-4 py-[11px] text-sm font-bold text-white shadow-[0_4px_14px_rgba(47,107,255,.45)] disabled:opacity-60">
            {{ busy() ? 'Signing in...' : 'Sign in' }}
          </button>
        </form>

        <a routerLink="/dashboard" class="mt-4 block text-center text-xs font-semibold text-[#39406b] no-underline hover:text-[#101440]">Read the board without signing in</a>
      </section>
    </main>
  `
})
export class Signin {
  private auth = inject(Auth);
  private router = inject(Router);

  email = '';
  password = '';
  readonly busy = signal(false);
  readonly error = signal('');

  useDemo() {
    this.email = 'demo@taskpro.dev';
    this.password = 'TaskPro123';
  }

  submit() {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    this.auth.signin(this.email.trim(), this.password).subscribe({
      next: res => {
        this.auth.remember(res.token, res.user);
        this.busy.set(false);
        this.router.navigate(['/dashboard']);
      },
      error: err => {
        this.busy.set(false);
        this.error.set(err?.error?.title ?? err?.error?.detail ?? 'Could not sign in. Check the email and password.');
      }
    });
  }
}
