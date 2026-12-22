import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Store, COLS, initials, hue } from '../store';
import { Icon } from '../ui/icon';
import { ui } from '../ui/classes';

@Component({
  selector: 'app-calendar',
  imports: [RouterLink, Icon],
  template: `
  <div [class]="ui.pageHead">
    <p [class]="ui.eyebrow">Schedule</p>
    <h1 [class]="ui.pageTitle">Calendar</h1>
    <p [class]="ui.pageSub">The workspace does not store due dates yet, so TaskPro gives each task a date derived from its id, spread over the next 30 days. These dates are not server data.</p>
  </div>

  <div class="mb-[14px] flex items-center justify-between gap-3">
    <div class="flex min-w-0 items-center gap-[10px]">
      <button class="relative grid h-10 w-10 cursor-pointer place-items-center rounded-full border border-line bg-white p-0 text-fg-2 hover:border-acc-line hover:bg-acc-soft hover:text-acc-2" (click)="shift(-1)" aria-label="Previous month"><app-icon name="chev-left" [size]="18" /></button>
      <h2 class="whitespace-nowrap text-md">{{ label() }}</h2>
      <button class="relative grid h-10 w-10 cursor-pointer place-items-center rounded-full border border-line bg-white p-0 text-fg-2 hover:border-acc-line hover:bg-acc-soft hover:text-acc-2" (click)="shift(1)" aria-label="Next month"><app-icon name="chev-right" [size]="18" /></button>
    </div>
    <button [class]="ui.btnSm + ' ' + ui.btnQuiet" (click)="today()">Today</button>
  </div>

  @if (s.loading()) { <div [class]="ui.spinner"></div> }
  @else if (s.error()) { <div [class]="ui.err"><app-icon name="alert" [size]="18" /> {{ s.error() }}</div> }
  @else {
    <div [class]="ui.card + ' hidden md:block'">
      <div class="grid grid-cols-7 gap-[5px]">@for (d of days; track d) { <b class="pt-[2px] pb-[6px] text-center text-micro font-bold uppercase tracking-[.1em] text-mut-2">{{ d }}</b> }</div>
      <div class="grid grid-cols-7 gap-[5px]">
        @for (c of cells(); track $index) {
          <div [class]="cellClass(c)">
            @if (c.day) {
              <span [class]="'text-xs font-bold ' + (c.today ? 'text-acc-2' : 'text-mut')">{{ c.day }}</span>
              @for (t of c.tasks.slice(0, 2); track t.id) {
                <a [routerLink]="['/task', t.id]" class="overflow-hidden text-ellipsis whitespace-nowrap rounded-[4px] border-l-2 border-l-[color:var(--c)] bg-[rgba(28,36,96,.05)] px-[5px] py-[3px] text-[11px] text-fg-2 no-underline transition-[background-color,color] duration-[180ms] hover:bg-[rgba(28,36,96,.12)] hover:text-fg" [style.--c]="col(t.status)" [title]="t.title">{{ t.title }}</a>
              }
              @if (c.tasks.length > 2) {
                <span class="pl-[3px] text-[10px] text-mut-2">+{{ c.tasks.length - 2 }} more</span>
              }
            }
          </div>
        }
      </div>
    </div>

    <div class="flex flex-col gap-[14px] md:hidden">
      @if (!agenda().length) {
        <div [class]="ui.empty + ' ' + ui.card">
          <app-icon name="calendar" [size]="20" />
          <span [class]="ui.emptyBig">Nothing due in {{ label() }}</span>
          <span>Use the arrows to look at another month.</span>
        </div>
      }
      @for (d of agenda(); track d.key) {
        <section class="flex flex-col gap-[6px]">
          <header class="flex items-center gap-2 px-[2px] pt-0 pb-[2px]"><b class="font-display text-md">{{ d.day }}</b><span class="text-micro font-bold uppercase tracking-[.1em] text-mut-2">{{ d.weekday }}</span>
            @if (d.today) { <em [class]="ui.pill + ' ' + ui.pillTag + ' ml-auto not-italic'">Today</em> }
          </header>
          @for (t of d.tasks; track t.id) {
            <a class="flex min-w-0 items-center gap-[10px] rounded-sm border border-line bg-card px-3 py-[11px] text-fg no-underline transition-[border-color,background-color,transform] duration-200 hover:translate-x-[2px] hover:border-acc-line hover:bg-panel-2" [routerLink]="['/task', t.id]">
              <i class="h-[18px] w-[3px] flex-none rounded-[2px]" [style.background]="col(t.status)"></i>
              <span class="min-w-0 flex-1 overflow-hidden text-ellipsis whitespace-nowrap text-sm font-semibold">{{ t.title }}</span>
              @if (s.user(t.userId); as u) {
                <span [class]="ui.avXs" [style.--h]="hue(u.id)" [title]="u.name">{{ initials(u.name) }}</span>
              }
            </a>
          }
        </section>
      }
    </div>

    <p [class]="ui.legend">
      <b class="font-bold text-fg-2">From the workspace:</b> the tasks and their columns. <b class="font-bold text-fg-2">Derived by TaskPro:</b> every date on this page.
    </p>
  }`
})
export class Calendar {
  s = inject(Store); initials = initials; hue = hue; ui = ui;
  days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  ref = signal(new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  label = computed(() => this.ref().toLocaleString('en', { month: 'long', year: 'numeric' }));
  col(st: string) { return COLS.find(c => c.id === st)!.color; }

  /** A day cell: an empty lead-in, a plain day, or today. */
  cellClass(c: { day: number; today: boolean }) {
    const base = 'flex min-h-[92px] min-w-0 flex-col gap-1 overflow-hidden rounded-xs border p-[5px] transition-[border-color,background-color] duration-200 ';
    if (!c.day) return base + 'border-transparent bg-transparent';
    if (c.today) return base + 'border-acc-line bg-acc-soft';
    return base + 'border-line-2 bg-[rgba(28,36,96,.015)] hover:border-line hover:bg-[rgba(28,36,96,.04)]';
  }

  shift(n: number) { const r = this.ref(); this.ref.set(new Date(r.getFullYear(), r.getMonth() + n, 1)); }
  today() { const n = new Date(); this.ref.set(new Date(n.getFullYear(), n.getMonth(), 1)); }
  due(id: number) {
    const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + ((id * 7) % 30)); return d;
  }
  private inMonth = (d: Date, r: Date) => d.getFullYear() === r.getFullYear() && d.getMonth() === r.getMonth();
  cells = computed(() => {
    const r = this.ref(), first = r.getDay(), n = new Date(r.getFullYear(), r.getMonth() + 1, 0).getDate();
    const now = new Date(); const out: { day: number; today: boolean; tasks: any[] }[] = [];
    for (let i = 0; i < first; i++) out.push({ day: 0, today: false, tasks: [] });
    const tasks = this.s.tasks().map(t => ({ t, d: this.due(t.id) }));
    for (let d = 1; d <= n; d++) out.push({
      day: d,
      today: now.getFullYear() === r.getFullYear() && now.getMonth() === r.getMonth() && now.getDate() === d,
      tasks: tasks.filter(x => this.inMonth(x.d, r) && x.d.getDate() === d).map(x => x.t)
    });
    return out;
  });
  agenda = computed(() => {
    const r = this.ref(); const now = new Date();
    return this.cells().filter(c => c.day && c.tasks.length).map(c => {
      const date = new Date(r.getFullYear(), r.getMonth(), c.day);
      return {
        key: date.toISOString(), day: c.day,
        weekday: date.toLocaleString('en', { weekday: 'long' }),
        today: c.today, tasks: c.tasks
      };
    });
  });
}
