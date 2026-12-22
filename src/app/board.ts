import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { CdkDrag, CdkDragDrop, CdkDropList, CdkDropListGroup } from '@angular/cdk/drag-drop';
import { Store, COLS, Status, Task, initials, hue } from './store';
import { Icon } from './ui/icon';

@Component({
  selector: 'app-board',
  imports: [RouterLink, FormsModule, Icon, CdkDropListGroup, CdkDropList, CdkDrag],
  template: `
  <div class="bar">
    <div class="filters">
      <select aria-label="Filter by assignee" [ngModel]="s.assignee()" (ngModelChange)="setAssignee(+$event)">
        <option [value]="0">All assignees</option>
        @for (u of s.users(); track u.id) { <option [value]="u.id">{{ u.name }}</option> }
      </select>
      <select aria-label="Filter by project" [ngModel]="s.project()" (ngModelChange)="setProject(+$event)">
        <option [value]="0">All projects</option>
        @for (p of projects; track p.id) { <option [value]="p.id">{{ p.name }}</option> }
      </select>
      <select aria-label="Filter by priority" [ngModel]="s.priority()" (ngModelChange)="s.priority.set($event)">
        <option value="">All priorities</option><option>High</option><option>Medium</option><option>Low</option>
      </select>
      @if (s.activeFilters()) {
        <button class="btn btn-quiet btn-sm clear" (click)="clear()">
          <app-icon name="x" [size]="13" /> Clear {{ s.activeFilters() }}
        </button>
      }
    </div>
    <button class="btn btn-primary new" (click)="adding.set(!adding())" [attr.aria-expanded]="adding()">
      <app-icon [name]="adding() ? 'x' : 'plus'" [size]="16" [weight]="2.4" />
      {{ adding() ? 'Close' : 'New task' }}
    </button>
  </div>

  @if (adding()) {
    <form class="newf card" (ngSubmit)="create()">
      <label class="fld wide">Task title
        <input name="t" [(ngModel)]="nt.title" placeholder="What needs to be done?" required aria-label="Task title" />
      </label>
      <label class="fld">Assignee
        <select name="u" [(ngModel)]="nt.userId" aria-label="Assignee">
          @for (u of s.users(); track u.id) { <option [ngValue]="u.id">{{ u.name }}</option> }
        </select>
      </label>
      <label class="fld">Column
        <select name="st" [(ngModel)]="nt.status" aria-label="Column">
          @for (c of cols; track c.id) { <option [value]="c.id">{{ c.label }}</option> }
        </select>
      </label>
      <label class="fld"><span class="lab">Priority</span>
        <select name="p" [(ngModel)]="nt.priority" aria-label="Priority">
          <option>High</option><option>Medium</option><option>Low</option>
        </select>
      </label>
      <p class="formhint">Adds to <b>{{ newProjectName() }}</b> · priority and tag are derived from the task id</p>
      <div class="newf-act">
        <button class="btn btn-quiet" type="button" (click)="adding.set(false)">Cancel</button>
        <button class="btn btn-primary" type="submit" [disabled]="!nt.title.trim()">Add task</button>
      </div>
    </form>
  }

  @if (s.loading()) {
    <div class="cols loading">
      @for (c of cols; track c.id) { <div class="col"><div class="skel"></div><div class="skel"></div><div class="skel"></div></div> }
    </div>
  } @else if (s.error()) {
    <div class="err">
      <app-icon name="alert" [size]="18" /> {{ s.error() }}
      <button class="btn btn-ghost btn-sm" (click)="s.fetch()">Try again</button>
    </div>
  } @else {
    <div class="seg" role="tablist" aria-label="Board columns">
      @for (c of cols; track c.id) {
        <button role="tab" [attr.aria-selected]="view() === c.id" [class.on]="view() === c.id"
          (click)="view.set(c.id)" [style.--c]="c.color">
          {{ c.label }} <em>{{ s.by(c.id).length }}</em>
        </button>
      }
    </div>

    <div class="cols" cdkDropListGroup>
      @for (c of cols; track c.id) {
        <section class="col" [class.cur]="view() === c.id" [attr.aria-label]="c.label + ' column'">
          <header class="col-h">
            <i class="dot" [style.background]="c.color"></i>
            <h2>{{ c.label }}</h2>
            <span class="pill count">{{ s.by(c.id).length }}</span>
          </header>
          <div class="list" cdkDropList [cdkDropListData]="c.id" (cdkDropListDropped)="dropped($event)">
            @for (t of s.by(c.id).slice(0, limit()); track t.id) {
              <article class="task" cdkDrag [cdkDragData]="t.id" [cdkDragStartDelay]="{ mouse: 0, touch: 220 }"
                [class.flash]="s.flash() === t.id" animate.enter="task-in" animate.leave="task-out">
                <a [routerLink]="['/task', t.id]" class="title">{{ t.title }}</a>
                <div class="t-foot">
                  @if (s.user(t.userId); as u) {
                    <span class="who" [title]="u.name">
                      <span class="av xs" [style.--h]="hue(u.id)">{{ initials(u.name) }}</span>
                      <span class="nm">{{ u.name }}</span>
                    </span>
                  }
                  <span class="pill der prio" [class]="'pill der prio ' + t.priority"
                    title="Priority is derived by TaskPro from the task id, not from the API">{{ t.priority }}</span>
                  <select class="mv" [attr.aria-label]="'Move ' + t.title + ' to another column'"
                    [ngModel]="t.status" (ngModelChange)="s.move(t.id, $event)" (click)="$event.stopPropagation()">
                    @for (x of cols; track x.id) { <option [value]="x.id">{{ x.label }}</option> }
                  </select>
                </div>
              </article>
            } @empty {
              <div class="empty">
                <app-icon name="spark" [size]="20" />
                <span>{{ s.activeFilters() ? 'Nothing here matches the filters.' : 'Nothing here yet.' }}</span>
                @if (s.activeFilters()) { <button class="btn btn-quiet btn-sm" (click)="clear()">Clear filters</button> }
              </div>
            }
            @if (s.by(c.id).length > limit()) {
              <button class="btn btn-quiet btn-sm more" (click)="limit.set(limit() + 12)">
                Show {{ s.by(c.id).length - limit() }} more
              </button>
            }
          </div>
        </section>
      }
    </div>

    <p class="legend">
      <b>Saved:</b> every move, reorder, edit, new task and delete goes to the TaskPro API and stays there.
      <b>Sample data:</b> the boards, people and tasks were seeded into the database for this demo.
      <b>Live:</b> the teammate that moves a card now and then is simulated in the browser.
    </p>
  }`,
  styles: `
  .bar{display:flex;flex-direction:column;gap:10px;margin-bottom:14px}
  .filters{display:flex;gap:6px;flex-wrap:nowrap;align-items:center}
  .filters select{
    width:auto;flex:1 1 0;min-width:0;font-size:11.5px;
    padding:9px 22px 9px 8px;background-position:right 7px center;
  }
  .clear{flex:none}
  .new{width:100%}
  .newf{display:grid;grid-template-columns:1fr;gap:12px;margin-bottom:16px}
  .newf .hint{text-transform:none;letter-spacing:0;font-weight:600;color:var(--acc-2);opacity:.9}
  .newf-act{display:flex;gap:8px;justify-content:flex-end}
  .formhint{grid-column:1/-1;margin:0;font-size:var(--fs-xs);color:var(--mut)}
  .formhint b{color:var(--fg-2)}

  .seg{display:flex;gap:6px;margin-bottom:14px;background:var(--panel);border:1px solid var(--line);border-radius:var(--r-full);padding:4px}
  .seg button{
    flex:1;min-width:0;display:inline-flex;align-items:center;justify-content:center;gap:6px;
    background:none;border:0;border-radius:var(--r-full);padding:8px 6px;
    color:var(--mut);font-size:var(--fs-xs);font-weight:700;cursor:pointer;
    transition:background .2s,color .2s;
  }
  .seg button em{font-style:normal;font-variant-numeric:tabular-nums;opacity:.8}
  .seg button:hover{color:var(--fg)}
  .seg button.on{background:#fff;color:var(--fg);box-shadow:inset 0 0 0 1px var(--line)}
  .seg button.on em{color:var(--c);opacity:1}

  .cols{display:grid;grid-template-columns:1fr;gap:14px;align-items:start}
  .col{
    display:none;flex-direction:column;gap:10px;
    background:var(--card);border:1px solid var(--line);border-radius:var(--r-lg);
    padding:12px;transition:border-color .2s,background .2s;
  }
  .col.cur{display:flex}
  .col:has(.cdk-drop-list-dragging),.col:has(.cdk-drop-list-receiving){border-color:var(--acc);background:rgba(74,99,255,.06)}
  .col-h{display:flex;align-items:center;gap:8px;padding:2px 2px 4px}
  .col-h h2{font-size:var(--fs-sm);letter-spacing:.02em}
  .col-h .dot{width:8px;height:8px;border-radius:50%;flex:none;box-shadow:0 0 10px currentColor}
  .col-h .pill{margin-left:auto}

  .list{display:flex;flex-direction:column;gap:10px;min-height:80px}

  .task{
    display:flex;flex-direction:column;gap:10px;
    background:var(--panel);border:1px solid var(--line-2);border-radius:var(--r);
    padding:12px;cursor:grab;touch-action:pan-y;
    transition:border-color .2s,background .2s,box-shadow .2s;
  }
  .task:hover{border-color:rgba(74,99,255,.5);background:var(--panel-2);box-shadow:var(--sh-2)}
  .task:active{cursor:grabbing}
  .title{
    text-decoration:none;color:var(--fg);font-weight:600;font-size:var(--fs);
    line-height:1.4;overflow-wrap:anywhere;
  }
  .task:hover .title{color:var(--fg)}
  .t-foot{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
  .who{display:inline-flex;align-items:center;gap:6px;min-width:0}
  .nm{font-size:var(--fs-xs);color:var(--mut);max-width:9.5em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .prio{flex:none;margin-left:auto}
  .mv{
    margin-left:0;width:auto;max-width:100%;font-size:var(--fs-xs);
    padding:5px 26px 5px 9px;border-radius:var(--r-full);
    background-color:rgba(28,36,96,.04);color:var(--mut);border-color:var(--line-2);
    background-position:right 8px center;
  }
  .mv:hover{color:var(--fg)}
  .more{align-self:flex-start}
  .legend{
    margin:16px 0 0;font-size:var(--fs-xs);color:var(--mut);line-height:1.6;
    border-top:1px solid var(--line-2);padding-top:12px;
  }
  .legend b{color:var(--fg-2);font-weight:700}
  .loading .col{display:flex}

  @media (min-width:760px){
    .bar{flex-direction:row;align-items:center;justify-content:space-between}
    .filters{flex:1 1 auto;gap:8px;flex-wrap:wrap}
    .filters select{flex:0 1 180px;font-size:var(--fs-sm);padding:9px 30px 9px 12px;background-position:right 10px center}
    .new{width:auto}
    .newf{grid-template-columns:1fr 1fr;gap:12px 14px}
    .newf .wide{grid-column:1 / -1}
    .newf-act{grid-column:1 / -1}
    .nm{max-width:12em}
  }
  @media (min-width:1080px){
    .seg{display:none}
    .cols{grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}
    .col{display:flex}
    .newf{grid-template-columns:2fr 1fr 1fr 1fr;align-items:end}
    .newf .wide{grid-column:auto}
    .newf-act{grid-column:auto;align-self:end}
    .list{max-height:calc(100vh - 330px);overflow:auto;padding-right:2px}
  }`
})
export class Board {
  s = inject(Store);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  cols = COLS; initials = initials; hue = hue;
  /** Boards come from the API; the filter list follows them. */
  get projects() { return this.s.boards(); }
  view = signal<Status>('todo');
  limit = signal(15);
  adding = signal(false);
  nt = { title: '', userId: 1, priority: 'Medium' as Task['priority'], status: 'todo' as Status };
  newProjectName() { return this.s.proj(this.s.project() || 1)?.name ?? 'the board'; }

  constructor() {
    const q = this.route.snapshot.queryParamMap;
    this.s.assignee.set(+(q.get('assignee') || 0));
    this.s.project.set(+(q.get('project') || 0));
  }
  setProject(v: number) {
    this.s.project.set(v);
    this.router.navigate([], {
      relativeTo: this.route, replaceUrl: true,
      queryParams: { project: v || null }, queryParamsHandling: 'merge'
    });
  }
  setAssignee(v: number) {
    this.s.assignee.set(v);
    this.router.navigate([], {
      relativeTo: this.route, replaceUrl: true,
      queryParams: { assignee: v || null }, queryParamsHandling: 'merge'
    });
  }
  clear() {
    this.s.clearFilters();
    this.router.navigate([], { relativeTo: this.route, replaceUrl: true, queryParams: {} });
  }
  /** CDK drop: same column reorders, another column moves the card there. */
  dropped(e: CdkDragDrop<Status>) {
    this.s.reorder(e.item.data as number, e.container.data, e.currentIndex);
  }
  create() {
    const title = this.nt.title.trim();
    if (!title) return;
    this.s.add({ ...this.nt, title, tag: 'Feature', projectId: this.s.project() || 1 });
    this.nt.title = '';
    this.adding.set(false);
  }
}
