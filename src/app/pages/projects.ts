import { Component, inject, computed } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Store, initials } from '../store';
import { Icon } from '../ui/icon';
import { ui } from '../ui/classes';

@Component({
  selector: 'app-projects',
  imports: [RouterLink, Icon],
  template: `
  <div [class]="ui.pageHead">
    <p [class]="ui.eyebrow">Work</p>
    <h1 [class]="ui.pageTitle">Projects</h1>
    <p [class]="ui.pageSub">Every board in the workspace. Each one owns a slice of the board, and the progress below is counted from its tasks.</p>
  </div>

  @if (s.loading()) { <div [class]="ui.spinner"></div> }
  @else if (s.error()) { <div [class]="ui.err"><app-icon name="alert" [size]="18" /> {{ s.error() }}</div> }
  @else {
    <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-[14px] lg:grid-cols-3 lg:gap-4">
      @for (p of items(); track p.id) {
        <article [class]="ui.card + ' flex flex-col gap-3 transition-[border-color,transform,box-shadow] duration-[250ms] ease-brand hover:-translate-y-[3px] hover:border-[rgba(74,99,255,.45)] hover:shadow-2'">
          <div class="flex items-center justify-between gap-[10px]">
            <span class="flex-none rounded-full border border-acc-line bg-acc-soft px-[9px] py-[3px] font-display text-xs font-extrabold tracking-[.1em] text-acc-2">P{{ pad(p.id) }}</span>
            <span [class]="ui.pill + ' ' + ui.pillCount">{{ p.pct }}% done</span>
          </div>

          <h2 class="mb-3 text-md leading-[1.25]">{{ p.name }}</h2>
          <p class="m-0 text-xs leading-[1.55] text-mut">{{ p.brief }}</p>

          <div class="mt-[2px] h-[6px] overflow-hidden rounded-full bg-[rgba(28,36,96,.07)]" role="img" [attr.aria-label]="p.done + ' of ' + p.total + ' tasks done'">
            <i class="block h-full rounded-full bg-grad shadow-[0_0_12px_rgba(74,99,255,.6)] transition-[width] duration-[400ms] ease-brand" [style.width.%]="p.pct"></i>
          </div>
          <div class="flex items-center justify-between gap-2 text-xs text-mut">
            <span>{{ p.done }} of {{ p.total }} tasks done</span>
            <ul class="m-0 flex list-none gap-[10px] p-0">
              <li class="inline-flex items-center gap-[5px] tabular-nums"><i class="h-[6px] w-[6px] flex-none rounded-full bg-todo"></i>{{ p.todo }}</li>
              <li class="inline-flex items-center gap-[5px] tabular-nums"><i class="h-[6px] w-[6px] flex-none rounded-full bg-prog"></i>{{ p.prog }}</li>
              <li class="inline-flex items-center gap-[5px] tabular-nums"><i class="h-[6px] w-[6px] flex-none rounded-full bg-done"></i>{{ p.done }}</li>
            </ul>
          </div>

          <div class="mt-auto flex items-center justify-between gap-[10px]">
            <a [class]="ui.link + ' inline-flex items-center gap-[6px] text-xs'" [routerLink]="['/tasks']" [queryParams]="{ project: p.id }">
              Open board <app-icon name="arrow-right" [size]="14" />
            </a>
            @if (s.user(p.lead); as u) {
              <span class="inline-flex min-w-0 items-center gap-[6px] text-xs text-mut" [title]="u.name + ' · ' + u.role">
                <span [class]="ui.avXs" [style.--h]="u.hue">{{ initials(u.name) }}</span>{{ u.name.split(' ')[0] }}
              </span>
            }
          </div>
        </article>
      }
    </div>

    <p [class]="ui.legend">
      Names and briefs come from the workspace's boards. Each board counts the tasks whose board id points at it, so the progress is real.
    </p>
  }`
})
export class Projects {
  s = inject(Store); initials = initials; ui = ui;
  pad = (n: number) => String(n).padStart(2, '0');
  /** The person with the most tasks in the project, tie-broken by team order. */
  private busiest(ts: { userId: number }[]) {
    const n = new Map<number, number>();
    ts.forEach(t => n.set(t.userId, (n.get(t.userId) || 0) + 1));
    return [...n.entries()].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]?.[0] ?? 1;
  }
  items = computed(() => this.s.boards().map(p => {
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
