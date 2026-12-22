import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Store, initials, hue } from '../store';
import { Icon } from '../ui/icon';
import { ui } from '../ui/classes';

@Component({
  selector: 'app-team',
  imports: [RouterLink, Icon],
  template: `
  <div [class]="ui.pageHead">
    <p [class]="ui.eyebrow">People</p>
    <h1 [class]="ui.pageTitle">Team</h1>
    <p [class]="ui.pageSub">The people this workspace is staffed with, and what each of them is carrying on the board.</p>
  </div>

  @if (s.loading()) { <div [class]="ui.spinner"></div> }
  @else if (s.error()) { <div [class]="ui.err"><app-icon name="alert" [size]="18" /> {{ s.error() }}</div> }
  @else {
    <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-[14px] lg:grid-cols-3 lg:gap-4">
      @for (u of s.users(); track u.id) {
        <article [class]="ui.card + ' flex flex-col gap-[14px] transition-[border-color,transform,box-shadow] duration-[250ms] ease-brand hover:-translate-y-[3px] hover:border-[rgba(74,99,255,.45)] hover:shadow-2'">
          <div class="flex items-center gap-3">
            <span [class]="ui.avLg" [style.--h]="u.hue">{{ initials(u.name) }}</span>
            <div class="min-w-0">
              <h2 class="mb-3 text-md [overflow-wrap:anywhere]">{{ u.name }}</h2>
              <small class="text-xs font-semibold text-acc-2">{{ u.role }}</small>
            </div>
          </div>

          <div class="flex flex-wrap gap-[6px]">
            <span [class]="ui.pill + ' ' + ui.pillCount">{{ count(u.id, 'todo') }} to do</span>
            <span [class]="ui.pill + ' ' + ui.pillCount">{{ count(u.id, 'progress') }} in progress</span>
            <span [class]="ui.pill + ' ' + ui.pillCount">{{ count(u.id, 'done') }} done</span>
          </div>

          <div class="h-[5px] overflow-hidden rounded-full bg-[rgba(28,36,96,.07)]" role="img" [attr.aria-label]="done(u.id) + ' of ' + total(u.id) + ' tasks done'">
            <i class="block h-full rounded-full bg-grad shadow-[0_0_10px_rgba(74,99,255,.55)] transition-[width] duration-[400ms] ease-brand" [style.width.%]="pct(u.id)"></i>
          </div>

          <a [class]="ui.link + ' mt-auto inline-flex items-center gap-[6px] self-start text-xs'" [routerLink]="['/tasks']" [queryParams]="{ assignee: u.id }">
            View tasks <app-icon name="arrow-right" [size]="14" />
          </a>
        </article>
      }
    </div>

    <p [class]="ui.legend">
      Names and roles come from the workspace's members. The counts are computed from the tasks assigned to each person.
    </p>
  }`
})
export class Team {
  s = inject(Store); initials = initials; hue = hue; ui = ui;
  count(id: number, st: string) { return this.s.tasks().filter(t => t.userId === id && t.status === st).length; }
  total(id: number) { return this.s.tasks().filter(t => t.userId === id).length; }
  done(id: number) { return this.count(id, 'done'); }
  pct(id: number) { const t = this.total(id); return t ? Math.round(this.done(id) / t * 100) : 0; }
}
