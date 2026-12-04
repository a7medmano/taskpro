import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Store, initials, hue } from '../store';
import { Icon } from '../ui/icon';

@Component({
  selector: 'app-team',
  imports: [RouterLink, Icon],
  template: `
  <div class="page-head">
    <p class="eyebrow">People</p>
    <h1>Team</h1>
    <p class="sub">The six people this demo workspace is staffed with, and what each of them is carrying on the board.</p>
  </div>

  @if (s.loading()) { <div class="spinner"></div> }
  @else if (s.error()) { <div class="err"><app-icon name="alert" [size]="18" /> {{ s.error() }}</div> }
  @else {
    <div class="g">
      @for (u of s.users(); track u.id) {
        <article class="card person">
          <div class="h">
            <span class="av lg" [style.--h]="u.hue">{{ initials(u.name) }}</span>
            <div class="who">
              <h2>{{ u.name }}</h2>
              <small>{{ u.role }}</small>
            </div>
          </div>

          <div class="counts">
            <span class="pill count">{{ count(u.id, 'todo') }} to do</span>
            <span class="pill count">{{ count(u.id, 'progress') }} in progress</span>
            <span class="pill count">{{ count(u.id, 'done') }} done</span>
          </div>

          <div class="bar" role="img" [attr.aria-label]="done(u.id) + ' of ' + total(u.id) + ' tasks done'">
            <i [style.width.%]="pct(u.id)"></i>
          </div>

          <a class="link open" [routerLink]="['/tasks']" [queryParams]="{ assignee: u.id }">
            View tasks <app-icon name="arrow-right" [size]="14" />
          </a>
        </article>
      }
    </div>

    <p class="legend">
      Names and roles are part of the TaskPro demo set. The API has no people of its own here, so each record is assigned to one of these six by id.
    </p>
  }`,
  styles: `
  .g{display:grid;grid-template-columns:1fr;gap:12px}
  .person{display:flex;flex-direction:column;gap:14px;transition:border-color .25s,transform .25s var(--ease),box-shadow .25s}
  .person:hover{border-color:rgba(139,92,246,.45);transform:translateY(-3px);box-shadow:var(--sh-2)}
  .h{display:flex;gap:12px;align-items:center}
  .who{min-width:0}
  .who h2{font-size:var(--fs-md);overflow-wrap:anywhere}
  .who small{color:var(--acc-2);font-size:var(--fs-xs);font-weight:600}
  .counts{display:flex;gap:6px;flex-wrap:wrap}
  .bar{height:5px;background:rgba(255,255,255,.07);border-radius:var(--r-full);overflow:hidden}
  .bar i{display:block;height:100%;border-radius:var(--r-full);background:var(--grad);box-shadow:0 0 10px rgba(139,92,246,.55);transition:width .4s var(--ease)}
  .open{margin-top:auto;display:inline-flex;align-items:center;gap:6px;font-size:var(--fs-xs);align-self:flex-start}
  .legend{margin:18px 0 0;font-size:var(--fs-xs);color:var(--mut);border-top:1px solid var(--line-2);padding-top:12px;line-height:1.6}
  @media (min-width:760px){.g{grid-template-columns:repeat(2,1fr);gap:14px}}
  @media (min-width:1080px){.g{grid-template-columns:repeat(3,1fr);gap:16px}}`
})
export class Team {
  s = inject(Store); initials = initials; hue = hue;
  count(id: number, st: string) { return this.s.tasks().filter(t => t.userId === id && t.status === st).length; }
  total(id: number) { return this.s.tasks().filter(t => t.userId === id).length; }
  done(id: number) { return this.count(id, 'done'); }
  pct(id: number) { const t = this.total(id); return t ? Math.round(this.done(id) / t * 100) : 0; }
}
