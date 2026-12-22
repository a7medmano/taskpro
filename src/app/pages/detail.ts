import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink, Router } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { map } from 'rxjs';
import { Store, COLS, initials } from '../store';
import { commentsFor } from '../demo';
import { Icon } from '../ui/icon';
import { priorityPill, ui } from '../ui/classes';

@Component({
  selector: 'app-detail',
  imports: [RouterLink, FormsModule, Icon],
  template: `
  <a routerLink="/tasks" class="mb-[14px] inline-flex items-center gap-[6px] text-sm font-semibold text-mut no-underline transition-[color] duration-200 hover:text-fg"><app-icon name="arrow-left" [size]="15" /> Back to board</a>

  @if (s.loading()) { <div [class]="ui.spinner"></div> }
  @else if (!task()) {
    <div [class]="ui.card + ' flex flex-col items-start gap-[10px]'">
      <app-icon name="alert" [size]="20" />
      <h2 class="mb-3 text-h2">This task is not on the board</h2>
      <p class="m-0 text-mut">It may have been deleted, or the link is out of date.</p>
      <a [class]="ui.btnSm + ' ' + ui.btnGhost" routerLink="/tasks">Go to the board</a>
    </div>
  } @else {
    <div class="mb-[14px]">
      <p [class]="ui.eyebrow">Task {{ task()!.id }} · {{ project().name }}</p>
    </div>

    <div class="grid grid-cols-1 gap-[14px] lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] lg:items-start lg:gap-4">
      <div [class]="ui.card + ' flex flex-col gap-[14px]'">
        <label [class]="ui.field">Title
          <textarea class="-ml-[10px] w-[calc(100%+20px)] resize-none overflow-hidden border border-transparent bg-transparent px-[10px] py-[6px] font-display text-[clamp(18px,4.6vw,22px)] font-bold leading-[1.3] tracking-[-.01em] [field-sizing:content] hover:border-line" rows="2" [ngModel]="task()!.title"
            (change)="s.update(task()!.id, { title: $any($event.target).value.trim() || task()!.title })"
            (input)="grow($event)" aria-label="Task title"></textarea>
        </label>

        <div class="grid grid-cols-1 gap-[10px] sm:grid-cols-3">
          <label [class]="ui.field">Column
            <select [class]="ui.select" [ngModel]="task()!.status" (ngModelChange)="s.move(task()!.id, $event)" aria-label="Column">
              @for (c of cols; track c.id) { <option [value]="c.id">{{ c.label }}</option> }
            </select>
          </label>
          <label [class]="ui.field">Assignee
            <select [class]="ui.select" [ngModel]="task()!.userId" (ngModelChange)="s.update(task()!.id, { userId: +$event })" aria-label="Assignee">
              @for (u of s.users(); track u.id) { <option [ngValue]="u.id">{{ u.name }}</option> }
            </select>
          </label>
          <label [class]="ui.field"><span [class]="ui.fieldLabel">Priority</span>
            <select [class]="ui.select" [ngModel]="task()!.priority" (ngModelChange)="s.update(task()!.id, { priority: $event })" aria-label="Priority">
              <option>High</option><option>Medium</option><option>Low</option>
            </select>
          </label>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <a [class]="ui.pill + ' ' + ui.pillTag + ' no-underline transition-[background-color,color] duration-200 hover:bg-[rgba(74,99,255,.3)] hover:text-fg'" [routerLink]="['/tasks']" [queryParams]="{ project: project().id }">
            {{ project().name }}
          </a>
          <span [class]="ui.pill + ' ' + ui.pillTag" title="Label stored on the task">{{ task()!.tag }}</span>
          <span [class]="ui.pill + ' border-dashed ' + priorityPill(task()!.priority)" title="Priority stored on the task">{{ task()!.priority }} priority</span>
          @if (s.user(task()!.userId); as u) {
            <span class="inline-flex items-center gap-[6px] text-xs text-mut"><span [class]="ui.avXs" [style.--h]="u.hue">{{ initials(u.name) }}</span>{{ u.name }}</span>
          }
        </div>
        <p class="mt-[6px] text-xs text-mut-2">The label and the priority are columns on the task in the workspace database. Changes here are saved straight away.</p>

        <hr class="my-4 h-px border-0 bg-line-2" />

        <h2 class="mb-3 text-h2">Project brief</h2>
        <p class="m-0 text leading-[1.65] text-fg-2">{{ project().brief }}</p>
        <p class="mt-[6px] text-xs text-mut-2">The brief is stored on the board in the workspace database.</p>

        <hr class="my-4 h-px border-0 bg-line-2" />

        @if (!confirm()) {
          <button [class]="ui.btn + ' ' + ui.btnDanger + ' self-start'" (click)="confirm.set(true)"><app-icon name="trash" [size]="15" /> Delete task</button>
        } @else {
          <div class="rounded border border-[rgba(255,59,92,.35)] bg-[rgba(255,59,92,.08)] p-[14px]">
            <p class="mb-[10px] text-sm [overflow-wrap:anywhere]">Delete “{{ task()!.title }}” from this board?</p>
            <div class="flex justify-end gap-2">
              <button [class]="ui.btnSm + ' ' + ui.btnQuiet" (click)="confirm.set(false)">Cancel</button>
              <button [class]="ui.btnSm + ' ' + ui.btnDanger" (click)="del()">Yes, delete</button>
            </div>
          </div>
        }
      </div>

      <aside [class]="ui.card + ' lg:sticky lg:top-[88px]'">
        <div class="flex items-center justify-between gap-[10px]">
          <h2 class="mb-3 text-h2">Comments</h2>
          <span [class]="ui.pill + ' ' + ui.pillCount">{{ comments().length }}</span>
        </div>
        <p class="mt-[6px] text-xs text-mut-2">Demo comments, written for TaskPro</p>
        @for (c of comments(); track c.id) {
          <article class="flex gap-[10px] border-b border-line-2 py-[14px] last:border-b-0 last:pb-0">
            <span [class]="ui.avXs" [style.--h]="c.by.hue">{{ initials(c.by.name) }}</span>
            <div class="min-w-0">
              <b class="block text-sm [overflow-wrap:anywhere]">{{ c.by.name }}</b>
              <span class="mt-px block text-xs text-mut-2">{{ c.by.role }}</span>
              <p class="mt-[6px] text-sm leading-[1.55] text-mut [overflow-wrap:anywhere]">{{ c.text }}</p>
            </div>
          </article>
        }
      </aside>
    </div>
  }`
})
export class Detail {
  s = inject(Store); r = inject(Router); cols = COLS; initials = initials; ui = ui; priorityPill = priorityPill;
  id = toSignal(inject(ActivatedRoute).paramMap.pipe(map(p => +(p.get('id') || 0))), { initialValue: 0 });
  task = computed(() => this.s.tasks().find(t => t.id === this.id()));
  project = computed(() => this.s.proj(this.task()?.projectId ?? 1) ?? { id: 0, name: 'No board', brief: '', position: 0, taskCount: 0 });
  comments = computed(() => commentsFor(this.id()).map(c => ({
    ...c,
    by: this.s.user(c.byId) ?? { id: c.byId, name: 'Teammate', role: 'Team member', hue: 250 }
  })));
  confirm = signal(false);
  del() { this.s.remove(this.id()); this.r.navigateByUrl('/tasks'); }
  grow(e: Event) {
    const t = e.target as HTMLTextAreaElement;
    t.style.height = 'auto';
    t.style.height = t.scrollHeight + 'px';
  }
}
