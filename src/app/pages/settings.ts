import { Component, inject } from '@angular/core';
import { Store, initials } from '../store';
import { Icon } from '../ui/icon';
import { ui } from '../ui/classes';

@Component({
  selector: 'app-settings',
  imports: [Icon],
  template: `
  <div [class]="ui.pageHead">
    <p [class]="ui.eyebrow">Account</p>
    <h1 [class]="ui.pageTitle">Settings</h1>
    <p [class]="ui.pageSub">A seeded sample workspace, so there is no sign-in. Boards, tasks and people come from the live .NET API; every change you make on a task is saved to its Postgres database.</p>
  </div>

  <div class="grid grid-cols-1 items-start gap-[14px] sm:grid-cols-2 lg:grid-cols-3 [&>section:last-child]:col-span-full lg:[&>section:last-child]:col-auto">
    <section [class]="ui.card + ' flex flex-col gap-3'">
      <h2 class="mb-3 text-h2">Signed in as</h2>
      @if (s.me(); as u) {
        <div class="flex min-w-0 items-center gap-[14px]">
          <span [class]="ui.avLg" [style.--h]="u.hue">{{ initials(u.name) }}</span>
          <div class="flex min-w-0 flex-col gap-[3px]">
            <b class="font-display text-md">{{ u.name }}</b>
            <span class="text-xs font-semibold text-acc-2">{{ u.role }}</span>
          </div>
        </div>
        <p class="text-xs leading-[1.55] text-mut-2">The first member in the workspace. There is no sign-in yet, so this is not an account you can change.</p>
      }
    </section>

    <section [class]="ui.card + ' flex flex-col gap-3'">
      <h2 class="mb-3 text-h2">Your changes</h2>
      <p class="text-sm leading-[1.6] text-fg-2">Moves, reorders, edits, new tasks and deletes go straight to the workspace database and are stored there. The browser keeps no copy: a reload shows what the server has.</p>
      <div class="flex gap-7">
        <div class="flex flex-col gap-[2px]"><b class="font-display text-[28px] font-extrabold leading-none tracking-[-.03em]">{{ s.tasks().length }}</b><span [class]="ui.eyebrow">Tasks on the board</span></div>
        <div class="flex flex-col gap-[2px]"><b class="font-display text-[28px] font-extrabold leading-none tracking-[-.03em]">{{ s.boards().length }}</b><span [class]="ui.eyebrow">Boards</span></div>
      </div>
      <div class="flex flex-wrap gap-2">
        <button [class]="ui.btnSm + ' ' + ui.btnGhost" (click)="exportJson()"><app-icon name="download" [size]="15" /> Download JSON</button>
        <button [class]="ui.btnSm + ' ' + ui.btnQuiet" (click)="s.fetch()">Reload from the server</button>
      </div>
      <div class="flex items-center justify-between gap-3 border-t border-line-2 pt-3">
        <div>
          <b class="flex flex-wrap items-center gap-2 text-sm">Live updates <span [class]="ui.pill + ' border-dashed'">simulated</span></b>
          <p class="mt-1 text-xs leading-[1.55] text-mut-2">Status: {{ liveText() }}. A made-up teammate moves a card every 20 to 30 seconds, and the move is saved like any other.</p>
        </div>
        <button [class]="ui.btnSm + ' ' + ui.btnQuiet" (click)="s.setLive(!s.liveOn())" [attr.aria-pressed]="s.liveOn()">{{ s.liveOn() ? 'Turn off' : 'Turn on' }}</button>
      </div>
    </section>

    <section [class]="ui.card + ' flex flex-col gap-3'">
      <h2 class="mb-3 text-h2">What comes from where</h2>
      <dl class="m-0 flex flex-col gap-[10px]">
        <div class="flex flex-col gap-[2px]"><dt class="text-micro font-bold uppercase tracking-[.1em] text-acc-2">From the workspace</dt><dd class="m-0 text-sm leading-[1.55] text-mut">{{ s.apiTotal() }} tasks, {{ s.boards().length }} boards with their columns, {{ s.users().length }} people and the labels.</dd></div>
        <div class="flex flex-col gap-[2px]"><dt class="text-micro font-bold uppercase tracking-[.1em] text-acc-2">Stored</dt><dd class="m-0 text-sm leading-[1.55] text-mut">Moves, card order, edits, new tasks and deletes, in the workspace's Postgres database.</dd></div>
        <div class="flex flex-col gap-[2px]"><dt class="text-micro font-bold uppercase tracking-[.1em] text-acc-2">Seeded</dt><dd class="m-0 text-sm leading-[1.55] text-mut">The boards, people and tasks were seeded into that database and are served by the live .NET API. The comments on a task, and the teammate that moves cards, are written for this demo.</dd></div>
        <div class="flex flex-col gap-[2px]"><dt class="text-micro font-bold uppercase tracking-[.1em] text-acc-2">Derived</dt><dd class="m-0 text-sm leading-[1.55] text-mut">Calendar dates, which the workspace does not store yet.</dd></div>
        <div class="flex flex-col gap-[2px]"><dt class="text-micro font-bold uppercase tracking-[.1em] text-acc-2">Simulated</dt><dd class="m-0 text-sm leading-[1.55] text-mut">Live updates. A timer in the browser plays the part of a teammate moving cards; the moves it makes are saved like yours. Moves you make show up in your other open tabs for real.</dd></div>
      </dl>
    </section>
  </div>`
})
export class Settings {
  s = inject(Store); initials = initials; ui = ui;
  liveText() { return ({ off: 'off', connecting: 'connecting', open: 'connected', reconnecting: 'reconnecting' } as const)[this.s.liveStatus()]; }
  exportJson() {
    const blob = new Blob([this.s.snapshot()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'taskpro-changes.json';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
