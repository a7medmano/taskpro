import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink, Router } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { map } from 'rxjs';
import { Store, COLS, initials, hue } from '../store';
import { commentsFor } from '../demo';
import { Icon } from '../ui/icon';

@Component({
  selector: 'app-detail',
  imports: [RouterLink, FormsModule, Icon],
  template: `
  <a routerLink="/tasks" class="back"><app-icon name="arrow-left" [size]="15" /> Back to board</a>

  @if (s.loading()) { <div class="spinner"></div> }
  @else if (!task()) {
    <div class="card missing">
      <app-icon name="alert" [size]="20" />
      <h2>This task is not on the board</h2>
      <p class="muted">It may have been deleted, or the link is out of date.</p>
      <a class="btn btn-ghost btn-sm" routerLink="/tasks">Go to the board</a>
    </div>
  } @else {
    <div class="page-head">
      <p class="eyebrow">Task {{ task()!.id }} · {{ project().name }}</p>
    </div>

    <div class="wrap">
      <div class="card main-c">
        <label class="fld">Title
          <textarea class="ti" rows="2" [ngModel]="task()!.title"
            (change)="s.update(task()!.id, { title: $any($event.target).value.trim() || task()!.title })"
            (input)="grow($event)" aria-label="Task title"></textarea>
        </label>

        <div class="row">
          <label class="fld">Column
            <select [ngModel]="task()!.status" (ngModelChange)="s.move(task()!.id, $event)" aria-label="Column">
              @for (c of cols; track c.id) { <option [value]="c.id">{{ c.label }}</option> }
            </select>
          </label>
          <label class="fld">Assignee
            <select [ngModel]="task()!.userId" (ngModelChange)="s.update(task()!.id, { userId: +$event })" aria-label="Assignee">
              @for (u of s.users(); track u.id) { <option [ngValue]="u.id">{{ u.name }}</option> }
            </select>
          </label>
          <label class="fld"><span class="lab">Priority</span>
            <select [ngModel]="task()!.priority" (ngModelChange)="s.update(task()!.id, { priority: $event })" aria-label="Priority">
              <option>High</option><option>Medium</option><option>Low</option>
            </select>
          </label>
        </div>

        <div class="chips">
          <a class="pill tag proj-chip" [routerLink]="['/tasks']" [queryParams]="{ project: project().id }">
            {{ project().name }}
          </a>
          <span class="pill tag" title="Label stored on the task">{{ task()!.tag }}</span>
          <span class="pill der" [class]="'pill der ' + task()!.priority" title="Priority stored on the task">{{ task()!.priority }} priority</span>
          @if (s.user(task()!.userId); as u) {
            <span class="who"><span class="av xs" [style.--h]="u.hue">{{ initials(u.name) }}</span>{{ u.name }}</span>
          }
        </div>
        <p class="note">The label and the priority are columns on the task in the API. Changes here are saved straight away.</p>

        <hr class="hr" />

        <h2>Project brief</h2>
        <p class="brief">{{ project().brief }}</p>
        <p class="note">The brief is stored on the board in the API.</p>

        <hr class="hr" />

        @if (!confirm()) {
          <button class="btn btn-danger del" (click)="confirm.set(true)"><app-icon name="trash" [size]="15" /> Delete task</button>
        } @else {
          <div class="confirm">
            <p>Delete “{{ task()!.title }}” from this board?</p>
            <div class="cf-act">
              <button class="btn btn-quiet btn-sm" (click)="confirm.set(false)">Cancel</button>
              <button class="btn btn-danger btn-sm" (click)="del()">Yes, delete</button>
            </div>
          </div>
        }
      </div>

      <aside class="card side-c">
        <div class="side-h">
          <h2>Comments</h2>
          <span class="pill count">{{ comments().length }}</span>
        </div>
        <p class="note">Demo comments, written for TaskPro</p>
        @for (c of comments(); track c.id) {
          <article class="cm">
            <span class="av sm" [style.--h]="c.by.hue">{{ initials(c.by.name) }}</span>
            <div class="cm-b">
              <b>{{ c.by.name }}</b>
              <span class="role">{{ c.by.role }}</span>
              <p>{{ c.text }}</p>
            </div>
          </article>
        }
      </aside>
    </div>
  }`,
  styles: `
  .back{display:inline-flex;align-items:center;gap:6px;text-decoration:none;color:var(--mut);font-size:var(--fs-sm);font-weight:600;margin-bottom:14px;transition:color .2s}
  .back:hover{color:var(--fg)}
  .page-head{margin-bottom:14px}
  .wrap{display:grid;grid-template-columns:1fr;gap:14px}
  .main-c{display:flex;flex-direction:column;gap:14px}
  .ti{
    font-family:var(--font-display);font-size:clamp(18px,4.6vw,22px);font-weight:700;letter-spacing:-.01em;
    line-height:1.3;background:transparent;border-color:transparent;padding:6px 10px;
    margin-left:-10px;width:calc(100% + 20px);resize:none;overflow:hidden;field-sizing:content;
  }
  .ti:hover{border-color:var(--line)}
  .row{display:grid;grid-template-columns:1fr;gap:10px}
  .chips{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
  .proj-chip{text-decoration:none;transition:background .2s,color .2s}
  .proj-chip:hover{background:rgba(74,99,255,.3);color:var(--fg)}
  .who{display:inline-flex;align-items:center;gap:6px;font-size:var(--fs-xs);color:var(--mut)}
  h2{font-size:var(--fs-h2)}
  .brief{color:var(--fg-2);font-size:var(--fs);line-height:1.65}
  .note{color:var(--mut-2);font-size:var(--fs-xs);margin-top:6px}
  .confirm{background:rgba(255,59,92,.08);border:1px solid rgba(255,59,92,.35);border-radius:var(--r);padding:14px}
  .confirm p{font-size:var(--fs-sm);margin-bottom:10px;overflow-wrap:anywhere}
  .cf-act{display:flex;gap:8px;justify-content:flex-end}
  .del{align-self:flex-start}
  .side-h{display:flex;align-items:center;justify-content:space-between;gap:10px}
  .cm{display:flex;gap:10px;padding:14px 0;border-bottom:1px solid var(--line-2)}
  .cm:last-child{border-bottom:0;padding-bottom:0}
  .cm-b{min-width:0}
  .cm-b b{display:block;font-size:var(--fs-sm);overflow-wrap:anywhere}
  .role{display:block;color:var(--mut-2);font-size:var(--fs-xs);margin-top:1px}
  .cm-b p{margin-top:6px;color:var(--mut);font-size:var(--fs-sm);line-height:1.55;overflow-wrap:anywhere}
  .missing{display:flex;flex-direction:column;gap:10px;align-items:flex-start}
  @media (min-width:760px){.row{grid-template-columns:repeat(3,1fr)}}
  @media (min-width:1080px){
    .wrap{grid-template-columns:minmax(0,1.55fr) minmax(0,1fr);gap:16px;align-items:start}
    .side-c{position:sticky;top:88px}
  }`
})
export class Detail {
  s = inject(Store); r = inject(Router); cols = COLS; initials = initials; hue = hue;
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
