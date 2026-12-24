import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { CdkDrag, CdkDragDrop, CdkDropList, CdkDropListGroup } from '@angular/cdk/drag-drop';
import { Store, COLS, Status, Task, initials, hue } from './store';
import { Icon } from './ui/icon';
import { priorityPill, ui } from './ui/classes';

@Component({
  selector: 'app-board',
  imports: [RouterLink, FormsModule, Icon, CdkDropListGroup, CdkDropList, CdkDrag],
  template: `
  <div class="mb-[14px] flex flex-col gap-[10px] sm:flex-row sm:items-center sm:justify-between">
    <div class="flex flex-nowrap items-center gap-[6px] sm:flex-[1_1_auto] sm:flex-wrap sm:gap-2">
      <select [class]="filterSel" aria-label="Filter by assignee" [ngModel]="s.assignee()" (ngModelChange)="setAssignee(+$event)">
        <option [value]="0">All assignees</option>
        @for (u of s.users(); track u.id) { <option [value]="u.id">{{ u.name }}</option> }
      </select>
      <select [class]="filterSel" aria-label="Filter by project" [ngModel]="s.project()" (ngModelChange)="setProject(+$event)">
        <option [value]="0">All projects</option>
        @for (p of projects; track p.id) { <option [value]="p.id">{{ p.name }}</option> }
      </select>
      <select [class]="filterSel" aria-label="Filter by priority" [ngModel]="s.priority()" (ngModelChange)="s.priority.set($event)">
        <option value="">All priorities</option><option>High</option><option>Medium</option><option>Low</option>
      </select>
      @if (s.activeFilters()) {
        <button [class]="ui.btnSm + ' ' + ui.btnQuiet + ' flex-none'" (click)="clear()">
          <app-icon name="x" [size]="13" /> Clear {{ s.activeFilters() }}
        </button>
      }
    </div>
    <button [class]="ui.btn + ' ' + ui.btnPrimary + ' w-full sm:w-auto'" (click)="adding.set(!adding())" [attr.aria-expanded]="adding()">
      <app-icon [name]="adding() ? 'x' : 'plus'" [size]="16" [weight]="2.4" />
      {{ adding() ? 'Close' : 'New task' }}
    </button>
  </div>

  @if (adding()) {
    <form class="mb-4 grid grid-cols-1 gap-3 rounded-lg border border-line bg-card p-4 sm:grid-cols-2 sm:gap-x-[14px] sm:gap-y-3 lg:grid-cols-[2fr_1fr_1fr_1fr] lg:items-end" (ngSubmit)="create()">
      <label [class]="ui.field + ' sm:col-span-2 lg:col-auto'">Task title
        <input name="t" [class]="ui.input" [(ngModel)]="nt.title" placeholder="What needs to be done?" required aria-label="Task title" />
      </label>
      <label [class]="ui.field">Assignee
        <select name="u" [class]="ui.select" [(ngModel)]="nt.userId" aria-label="Assignee">
          @for (u of s.users(); track u.id) { <option [ngValue]="u.id">{{ u.name }}</option> }
        </select>
      </label>
      <label [class]="ui.field">Column
        <select name="st" [class]="ui.select" [(ngModel)]="nt.status" aria-label="Column">
          @for (c of cols; track c.id) { <option [value]="c.id">{{ c.label }}</option> }
        </select>
      </label>
      <label [class]="ui.field"><span [class]="ui.fieldLabel">Priority</span>
        <select name="p" [class]="ui.select" [(ngModel)]="nt.priority" aria-label="Priority">
          <option>High</option><option>Medium</option><option>Low</option>
        </select>
      </label>
      <p class="col-span-full m-0 text-xs text-mut">Adds to <b class="text-fg-2">{{ newProjectName() }}</b> · priority and tag are derived from the task id</p>
      <div class="flex justify-end gap-2 sm:col-span-2 lg:col-auto lg:self-end">
        <button [class]="ui.btn + ' ' + ui.btnQuiet" type="button" (click)="adding.set(false)">Cancel</button>
        <button [class]="ui.btn + ' ' + ui.btnPrimary" type="submit" [disabled]="!nt.title.trim()">Add task</button>
      </div>
    </form>
  }

  @if (s.loading()) {
    <div class="grid grid-cols-1 items-start gap-[14px] lg:grid-cols-3 lg:gap-4">
      @for (c of cols; track c.id) { <div class="flex flex-col gap-[10px] rounded-lg border border-line bg-card p-3"><div [class]="ui.skel"></div><div [class]="ui.skel"></div><div [class]="ui.skel"></div></div> }
    </div>
  } @else if (s.error()) {
    <div [class]="ui.err">
      <app-icon name="alert" [size]="18" /> {{ s.error() }}
      <button [class]="ui.btnSm + ' ' + ui.btnGhost" (click)="s.fetch()">Try again</button>
    </div>
  } @else {
    <div class="mb-[14px] flex gap-[6px] rounded-full border border-line bg-panel p-1 lg:hidden" role="tablist" aria-label="Board columns">
      @for (c of cols; track c.id) {
        <button role="tab" [attr.aria-selected]="view() === c.id"
          [class]="'inline-flex min-w-0 flex-1 cursor-pointer items-center justify-center gap-[6px] rounded-full border-0 px-[6px] py-2 text-xs font-bold transition-[background-color,color] duration-200 '
            + (view() === c.id ? 'bg-white text-fg shadow-[inset_0_0_0_1px_var(--line)]' : 'bg-transparent text-mut hover:text-fg')"
          (click)="view.set(c.id)" [style.--c]="c.color">
          {{ c.label }} <em [class]="'not-italic tabular-nums ' + (view() === c.id ? 'text-[color:var(--c)]' : 'opacity-80')">{{ s.by(c.id).length }}</em>
        </button>
      }
    </div>

    <div class="grid grid-cols-1 items-start gap-[14px] lg:grid-cols-3 lg:gap-4" cdkDropListGroup>
      @for (c of cols; track c.id) {
        <section [class]="colClass(view() === c.id)" [attr.aria-label]="c.label + ' column'">
          <header class="flex items-center gap-2 px-[2px] pt-[2px] pb-1">
            <i class="h-2 w-2 flex-none rounded-full shadow-[0_0_10px_currentColor]" [style.background]="c.color"></i>
            <h2 class="text-sm tracking-[.02em]">{{ c.label }}</h2>
            <span [class]="ui.pill + ' ' + ui.pillCount + ' ml-auto'">{{ s.by(c.id).length }}</span>
          </header>
          <div class="flex min-h-[80px] flex-col gap-[10px] lg:max-h-[calc(100vh-330px)] lg:overflow-auto lg:pr-[2px]" cdkDropList [cdkDropListData]="c.id" (cdkDropListDropped)="dropped($event)">
            @for (t of s.by(c.id).slice(0, limit()); track t.id) {
              <article cdkDrag [cdkDragData]="t.id" [cdkDragStartDelay]="{ mouse: 0, touch: 220 }"
                [class]="taskClass(s.flash() === t.id)" animate.enter="task-in" animate.leave="task-out">
                <a [routerLink]="['/task', t.id]" class="font-semibold text leading-[1.4] text-fg no-underline [overflow-wrap:anywhere]">{{ t.title }}</a>
                <div class="flex flex-wrap items-center gap-2">
                  @if (s.user(t.userId); as u) {
                    <span class="inline-flex min-w-0 items-center gap-[6px]" [title]="u.name">
                      <span [class]="ui.avXs" [style.--h]="hue(u.id)">{{ initials(u.name) }}</span>
                      <span class="max-w-[9.5em] overflow-hidden text-ellipsis whitespace-nowrap text-xs text-mut sm:max-w-[12em]">{{ u.name }}</span>
                    </span>
                  }
                  <span [class]="ui.pill + ' ml-auto flex-none border-dashed ' + priorityPill(t.priority)"
                    title="Priority is derived by TaskPro from the task id, not from the store">{{ t.priority }}</span>
                  <select [class]="moveSel" [attr.aria-label]="'Move ' + t.title + ' to another column'"
                    [ngModel]="t.status" (ngModelChange)="s.move(t.id, $event)" (click)="$event.stopPropagation()">
                    @for (x of cols; track x.id) { <option [value]="x.id">{{ x.label }}</option> }
                  </select>
                </div>
              </article>
            } @empty {
              <div [class]="ui.empty">
                <app-icon name="spark" [size]="20" />
                <span>{{ s.activeFilters() ? 'Nothing here matches the filters.' : 'Nothing here yet.' }}</span>
                @if (s.activeFilters()) { <button [class]="ui.btnSm + ' ' + ui.btnQuiet" (click)="clear()">Clear filters</button> }
              </div>
            }
            @if (s.by(c.id).length > limit()) {
              <button [class]="ui.btnSm + ' ' + ui.btnQuiet + ' self-start'" (click)="limit.set(limit() + 12)">
                Show {{ s.by(c.id).length - limit() }} more
              </button>
            }
          </div>
        </section>
      }
    </div>

    <p [class]="ui.legend">
      <b class="font-bold text-fg-2">Saved:</b> every move, reorder, edit, new task and delete is written to the workspace database and stays there.
      <b class="font-bold text-fg-2">Seeded:</b> the boards, people and tasks were seeded into that database and are served by the live .NET API.
      <b class="font-bold text-fg-2">Simulated:</b> the teammate that moves a card now and then, and the comments on a task, are written for this demo.
    </p>
  }`
})
export class Board {
  s = inject(Store);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  cols = COLS; initials = initials; hue = hue; ui = ui; priorityPill = priorityPill;
  /** Boards come from the store; the filter list follows them. */
  get projects() { return this.s.boards(); }
  view = signal<Status>('todo');
  limit = signal(15);
  adding = signal(false);
  nt = { title: '', userId: 1, priority: 'Medium' as Task['priority'], status: 'todo' as Status };

  /** The three filter selects: smaller type and a tighter caret than a form select. */
  filterSel =
    'w-auto min-w-0 flex-[1_1_0] cursor-pointer appearance-none rounded-sm border border-line bg-panel bg-caret bg-[position:right_7px_center] bg-no-repeat py-[9px] pl-2 pr-[22px] font-body text-[11.5px] leading-[normal] text-fg outline-none transition-[border-color,box-shadow,background-color] duration-200 hover:border-acc-3-line focus:border-acc focus:bg-panel-2 focus:shadow-[0_0_0_3px_var(--acc-soft)] sm:flex-[0_1_180px] sm:bg-[position:right_10px_center] sm:py-[9px] sm:pl-3 sm:pr-[30px] sm:text-sm';

  /** The per-card move menu. */
  moveSel =
    'w-auto max-w-full cursor-pointer appearance-none rounded-full border border-line-2 bg-[rgba(28,36,96,.04)] bg-caret bg-[position:right_8px_center] bg-no-repeat py-[5px] pl-[9px] pr-[26px] font-body text-xs leading-[normal] text-mut outline-none hover:text-fg';

  newProjectName() { return this.s.proj(this.s.project() || 1)?.name ?? 'the board'; }

  /** One column: stacked on a phone, side by side from 1080px. */
  colClass(current: boolean) {
    return 'flex-col gap-[10px] rounded-lg border border-line bg-card p-3 transition-[border-color,background-color] duration-200 '
      + '[&:has(.cdk-drop-list-dragging)]:border-acc [&:has(.cdk-drop-list-dragging)]:bg-[rgba(74,99,255,.06)] '
      + '[&:has(.cdk-drop-list-receiving)]:border-acc [&:has(.cdk-drop-list-receiving)]:bg-[rgba(74,99,255,.06)] '
      + (current ? 'flex' : 'hidden') + ' lg:flex';
  }

  /** A card, with the short highlight a live move leaves behind. */
  taskClass(flash: boolean) {
    return 'flex cursor-grab touch-pan-y flex-col gap-[10px] rounded border border-line-2 bg-panel p-3 '
      + 'transition-[border-color,background-color,box-shadow] duration-200 hover:border-[rgba(74,99,255,.5)] hover:bg-panel-2 hover:shadow-2 active:cursor-grabbing '
      + (flash ? 'flash' : '');
  }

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
