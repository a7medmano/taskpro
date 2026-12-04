import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Store, COLS, initials, hue } from '../store';
import { Icon } from '../ui/icon';

@Component({
  selector: 'app-calendar',
  imports: [RouterLink, Icon],
  template: `
  <div class="page-head">
    <p class="eyebrow">Schedule</p>
    <h1>Calendar</h1>
    <p class="sub">The API has no dates, so TaskPro gives each open task a due date derived from its id, spread over the next 30 days. These dates are not server data.</p>
  </div>

  <div class="toolbar">
    <div class="monthnav">
      <button class="btn-icon" (click)="shift(-1)" aria-label="Previous month"><app-icon name="chev-left" [size]="18" /></button>
      <h2>{{ label() }}</h2>
      <button class="btn-icon" (click)="shift(1)" aria-label="Next month"><app-icon name="chev-right" [size]="18" /></button>
    </div>
    <button class="btn btn-quiet btn-sm" (click)="today()">Today</button>
  </div>

  @if (s.loading()) { <div class="spinner"></div> }
  @else if (s.error()) { <div class="err"><app-icon name="alert" [size]="18" /> {{ s.error() }}</div> }
  @else {
    <div class="card month">
      <div class="grid head">@for (d of days; track d) { <b>{{ d }}</b> }</div>
      <div class="grid">
        @for (c of cells(); track $index) {
          <div class="cell" [class.out]="!c.day" [class.today]="c.today">
            @if (c.day) {
              <span class="n">{{ c.day }}</span>
              @for (t of c.tasks.slice(0, 2); track t.id) {
                <a [routerLink]="['/task', t.id]" class="ev" [style.--c]="col(t.status)" [title]="t.title">{{ t.title }}</a>
              }
              @if (c.tasks.length > 2) {
                <span class="more">+{{ c.tasks.length - 2 }} more</span>
              }
            }
          </div>
        }
      </div>
    </div>

    <div class="agenda">
      @if (!agenda().length) {
        <div class="empty card">
          <app-icon name="calendar" [size]="20" />
          <span class="big">Nothing due in {{ label() }}</span>
          <span>Use the arrows to look at another month.</span>
        </div>
      }
      @for (d of agenda(); track d.key) {
        <section class="day">
          <header><b>{{ d.day }}</b><span>{{ d.weekday }}</span>
            @if (d.today) { <em class="pill tag">Today</em> }
          </header>
          @for (t of d.tasks; track t.id) {
            <a class="row" [routerLink]="['/task', t.id]">
              <i [style.background]="col(t.status)"></i>
              <span class="tt">{{ t.title }}</span>
              @if (s.user(t.userId); as u) {
                <span class="av xs" [style.--h]="hue(u.id)" [title]="u.name">{{ initials(u.name) }}</span>
              }
            </a>
          }
        </section>
      }
    </div>

    <p class="legend">
      <b>From the API:</b> the tasks themselves. <b>Derived by TaskPro:</b> every date on this page, and the status colours.
    </p>
  }`,
  styles: `
  .toolbar{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:14px}
  .monthnav{display:flex;align-items:center;gap:10px;min-width:0}
  .monthnav h2{font-size:var(--fs-md);white-space:nowrap}
  .month{display:none}
  .grid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:5px}
  .head b{text-align:center;color:var(--mut-2);font-size:var(--fs-micro);letter-spacing:.1em;text-transform:uppercase;padding:2px 0 6px;font-weight:700}
  .cell{
    min-height:92px;border:1px solid var(--line-2);border-radius:var(--r-xs);
    padding:5px;background:rgba(255,255,255,.015);
    display:flex;flex-direction:column;gap:4px;overflow:hidden;min-width:0;
    transition:border-color .2s,background .2s;
  }
  .cell:hover{border-color:var(--line);background:rgba(255,255,255,.04)}
  .cell.out{background:transparent;border-color:transparent}
  .cell.today{border-color:var(--acc-line);background:var(--acc-soft)}
  .n{font-size:var(--fs-xs);font-weight:700;color:var(--mut)}
  .cell.today .n{color:var(--acc-2)}
  .ev{
    font-size:11px;text-decoration:none;color:var(--fg-2);
    background:rgba(255,255,255,.05);border-left:2px solid var(--c);
    padding:3px 5px;border-radius:4px;
    white-space:nowrap;overflow:hidden;text-overflow:ellipsis;
    transition:background .18s,color .18s;
  }
  .ev:hover{background:rgba(255,255,255,.12);color:#fff}
  .more{font-size:10px;color:var(--mut-2);padding-left:3px}

  .agenda{display:flex;flex-direction:column;gap:14px}
  .day{display:flex;flex-direction:column;gap:6px}
  .day header{display:flex;align-items:center;gap:8px;padding:0 2px 2px}
  .day header b{font-family:var(--font-display);font-size:var(--fs-md)}
  .day header span{font-size:var(--fs-micro);letter-spacing:.1em;text-transform:uppercase;color:var(--mut-2);font-weight:700}
  .day header em{font-style:normal;margin-left:auto}
  .row{
    display:flex;align-items:center;gap:10px;min-width:0;
    background:var(--card);border:1px solid var(--line);border-radius:var(--r-sm);
    padding:11px 12px;text-decoration:none;color:var(--fg);
    transition:border-color .2s,background .2s,transform .2s var(--ease);
  }
  .row:hover{border-color:var(--acc-line);background:var(--panel-2);transform:translateX(2px)}
  .row i{width:3px;height:18px;border-radius:2px;flex:none}
  .tt{flex:1;min-width:0;font-size:var(--fs-sm);font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}

  .legend{margin:16px 0 0;font-size:var(--fs-xs);color:var(--mut);border-top:1px solid var(--line-2);padding-top:12px}
  .legend b{color:var(--fg-2)}

  @media (min-width:900px){
    .month{display:block}
    .agenda{display:none}
  }`
})
export class Calendar {
  s = inject(Store); initials = initials; hue = hue;
  days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  ref = signal(new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  label = computed(() => this.ref().toLocaleString('en', { month: 'long', year: 'numeric' }));
  col(st: string) { return COLS.find(c => c.id === st)!.color; }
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
