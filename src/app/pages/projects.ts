import { Component, inject, computed } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Store, initials } from '../store';
import { PROJECTS } from '../demo';
import { Icon } from '../ui/icon';

@Component({
  selector: 'app-projects',
  imports: [RouterLink, Icon],
  template: `
  <div class="page-head">
    <p class="eyebrow">Work</p>
    <h1>Projects</h1>
    <p class="sub">Eight projects in this demo workspace. Each one owns a slice of the board, and the progress below is counted from those tasks.</p>
  </div>

  @if (s.loading()) { <div class="spinner"></div> }
  @else if (s.error()) { <div class="err"><app-icon name="alert" [size]="18" /> {{ s.error() }}</div> }
  @else {
    <div class="g">
      @for (p of items(); track p.id) {
        <article class="card proj">
          <div class="ph">
            <span class="num">P{{ pad(p.id) }}</span>
            <span class="pill count">{{ p.pct }}% done</span>
          </div>

          <h2>{{ p.name }}</h2>
          <p class="brief">{{ p.brief }}</p>

          <div class="bar" role="img" [attr.aria-label]="p.done + ' of ' + p.total + ' tasks done'">
            <i [style.width.%]="p.pct"></i>
          </div>
          <div class="meta">
            <span>{{ p.done }} of {{ p.total }} tasks done</span>
            <ul class="split">
              <li><i style="background:var(--todo)"></i>{{ p.todo }}</li>
              <li><i style="background:var(--prog)"></i>{{ p.prog }}</li>
              <li><i style="background:var(--done)"></i>{{ p.done }}</li>
            </ul>
          </div>

          <div class="foot">
            <a class="link open" [routerLink]="['/tasks']" [queryParams]="{ project: p.id }">
              Open board <app-icon name="arrow-right" [size]="14" />
            </a>
            @if (s.user(p.lead); as u) {
              <span class="lead" [title]="u.name + ' · ' + u.role">
                <span class="av xs" [style.--h]="u.hue">{{ initials(u.name) }}</span>{{ u.name.split(' ')[0] }}
              </span>
            }
          </div>
        </article>
      }
    </div>

    <p class="legend">
      Project names and briefs are part of the TaskPro demo set. Each project takes the tasks whose record id maps to it, so the counts are real; the API has no project field of its own.
    </p>
  }`,
  styles: `
  .g{display:grid;grid-template-columns:1fr;gap:12px}
  .proj{display:flex;flex-direction:column;gap:12px;transition:border-color .25s,transform .25s var(--ease),box-shadow .25s}
  .proj:hover{border-color:rgba(139,92,246,.45);transform:translateY(-3px);box-shadow:var(--sh-2)}
  .ph{display:flex;align-items:center;justify-content:space-between;gap:10px}
  .num{
    font-family:var(--font-display);font-size:var(--fs-xs);font-weight:800;letter-spacing:.1em;
    color:var(--acc-2);background:var(--acc-soft);border:1px solid var(--acc-line);
    padding:3px 9px;border-radius:var(--r-full);flex:none;
  }
  h2{font-size:var(--fs-md);line-height:1.25}
  .brief{color:var(--mut);font-size:var(--fs-xs);line-height:1.55;margin:0}
  .bar{height:6px;background:rgba(255,255,255,.07);border-radius:var(--r-full);overflow:hidden;margin-top:2px}
  .bar i{display:block;height:100%;border-radius:var(--r-full);background:var(--grad);box-shadow:0 0 12px rgba(139,92,246,.6);transition:width .4s var(--ease)}
  .meta{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:var(--fs-xs);color:var(--mut)}
  .split{display:flex;gap:10px;margin:0;padding:0;list-style:none}
  .split li{display:inline-flex;align-items:center;gap:5px;font-variant-numeric:tabular-nums}
  .split i{width:6px;height:6px;border-radius:50%;flex:none}
  .foot{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:auto}
  .open{display:inline-flex;align-items:center;gap:6px;font-size:var(--fs-xs)}
  .lead{display:inline-flex;align-items:center;gap:6px;font-size:var(--fs-xs);color:var(--mut);min-width:0}
  .legend{margin:18px 0 0;font-size:var(--fs-xs);color:var(--mut);border-top:1px solid var(--line-2);padding-top:12px;line-height:1.6}
  @media (min-width:760px){.g{grid-template-columns:repeat(2,1fr);gap:14px}}
  @media (min-width:1080px){.g{grid-template-columns:repeat(3,1fr);gap:16px}}`
})
export class Projects {
  s = inject(Store); initials = initials;
  pad = (n: number) => String(n).padStart(2, '0');
  /** The person with the most tasks in the project, tie-broken by team order. */
  private busiest(ts: { userId: number }[]) {
    const n = new Map<number, number>();
    ts.forEach(t => n.set(t.userId, (n.get(t.userId) || 0) + 1));
    return [...n.entries()].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]?.[0] ?? 1;
  }
  items = computed(() => PROJECTS.map(p => {
    const ts = this.s.tasks().filter(t => t.projectId === p.id);
    const done = ts.filter(t => t.status === 'done').length;
    const prog = ts.filter(t => t.status === 'progress').length;
    const lead = this.busiest(ts);
    return {
      ...p, lead, total: ts.length, done, prog, todo: ts.length - done - prog,
      pct: ts.length ? Math.round(done / ts.length * 100) : 0
    };
  }));
}
