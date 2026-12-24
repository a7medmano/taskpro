import { Auth } from './auth';
import { Injectable, computed, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { EMPTY, Subject, catchError, debounceTime, distinctUntilChanged, forkJoin, startWith, switchMap, tap } from 'rxjs';
import { Api, ApiBoard, ApiColumn, ApiMember, ApiTask, describeError } from './api';
import { Live, LiveMessage } from './live';
import { placeInColumn } from './order';
import { COLD_WAIT_MS, WARM_WAIT_MS, WAKE_HINT_MS, firstLoad } from './wake';

export type Status = 'todo' | 'progress' | 'done';
export type Priority = 'High' | 'Medium' | 'Low';
export interface Member { id: number; name: string; role: string; hue: number }
export interface Board { id: number; name: string; brief: string; position: number; taskCount: number }
export interface Task {
  id: number; userId: number; projectId: number; title: string;
  status: Status; priority: Priority; tag: string;
  columnId: number; labels: string[];
}

export const COLS: { id: Status; label: string; color: string }[] = [
  { id: 'todo', label: 'To Do', color: '#7c8cff' },
  { id: 'progress', label: 'In Progress', color: '#ff9a3c' },
  { id: 'done', label: 'Done', color: '#2ed6a0' }
];

/** Avatar hues come from the API's members; this keeps `hue()` usable from templates. */
const HUES = new Map<number, number>();

const statusOf = (slug: string): Status => (slug === 'progress' || slug === 'done' ? slug : 'todo');
const mapTask = (t: ApiTask): Task => ({
  id: t.id,
  userId: t.assigneeId ?? 0,
  projectId: t.boardId,
  title: t.title,
  status: statusOf(t.columnSlug),
  priority: (['High', 'Medium', 'Low'] as const).includes(t.priority as Priority) ? (t.priority as Priority) : 'Medium',
  tag: t.labels[0]?.name ?? 'Feature',
  columnId: t.columnId,
  labels: t.labels.map(l => l.name)
});

@Injectable({ providedIn: 'root' })
export class Store {
  private auth = inject(Auth);
  private api = inject(Api);
  private live = inject(Live);

  loading = signal(true);
  error = signal('');
  /** True when a load has run long enough that the API is probably waking up, not broken. */
  waking = signal(false);
  tasks = signal<Task[]>([]);
  users = signal<Member[]>([]);
  boards = signal<Board[]>([]);
  private columns = signal<ApiColumn[]>([]);
  private labels = signal<{ id: number; name: string }[]>([]);
  apiTotal = signal(0);
  search = signal('');
  /** The search box value after a short pause, so filtering does not run on every key. */
  private query = toSignal(toObservable(this.search).pipe(debounceTime(150), distinctUntilChanged()), { initialValue: '' });
  assignee = signal(0);
  project = signal(0);
  priority = signal('');
  // The sidebar identity is whoever is signed in. Before that there is no persona to show:
  // the first API member is a workspace teammate, not "you".
  me = computed(() => {
    const u = this.auth.user();
    if (!u) return undefined;
    return { id: u.id, name: u.name, role: u.email, hue: 262 } as Member;
  });
  toast = signal('');
  /** Task id that just changed from a live event, for a short highlight. */
  flash = signal(0);
  activity = signal<{ t: string; at: number }[]>([]);

  private loaded = false;
  private refresh$ = new Subject<void>();
  private wakeHint?: ReturnType<typeof setTimeout>;

  constructor() {
    // Load members, boards, columns, labels and tasks together. A new refresh cancels the old one.
    this.refresh$.pipe(
      startWith(undefined),
      tap(() => { this.loading.set(true); this.error.set(''); this.beginColdStart(); }),
      switchMap(() => firstLoad(forkJoin({
        members: this.api.members(),
        boards: this.api.boards(),
        columns: this.api.columns(),
        labels: this.api.labels(),
        tasks: this.api.tasks()
      })).pipe(
        catchError(err => { this.settle(); this.error.set(describeError(err)); this.loading.set(false); return EMPTY; })
      ))
    ).subscribe(data => this.hydrate(data));

    // Live events: simulated teammates and your other tabs.
    this.live.pick = () => this.pickLive();
    this.live.events$.subscribe(e => this.onLive(e));
  }

  /** Gives the load the cold-start budget and starts the message for a visitor who has to wait. */
  private beginColdStart() {
    this.api.setWait(COLD_WAIT_MS);
    this.waking.set(false);
    clearTimeout(this.wakeHint);
    this.wakeHint = setTimeout(() => this.waking.set(true), WAKE_HINT_MS);
  }

  /** Puts the request budget back to the warm one and stops the waking message. */
  private settle() {
    clearTimeout(this.wakeHint);
    this.waking.set(false);
    this.api.setWait(WARM_WAIT_MS);
  }

  load() {
    if (this.loaded) return;
    this.loaded = true;
    this.live.start();
  }
  fetch() { this.refresh$.next(); }

  private hydrate(d: { members: ApiMember[]; boards: ApiBoard[]; columns: ApiColumn[]; labels: { id: number; name: string }[]; tasks: ApiTask[] }) {
    this.settle();
    d.members.forEach(m => HUES.set(m.id, m.hue));
    this.users.set(d.members);
    this.boards.set(d.boards);
    this.columns.set(d.columns);
    this.labels.set(d.labels);
    this.tasks.set(d.tasks.map(mapTask));
    this.apiTotal.set(d.tasks.length);
    this.loading.set(false);
  }

  /** Re-reads the tasks after a write, without the loading skeleton. */
  private reload() {
    this.api.tasks().subscribe({
      next: list => { this.tasks.set(list.map(mapTask)); this.apiTotal.set(list.length); },
      error: () => { /* the optimistic state stays; the next load will reconcile */ }
    });
  }

  setLive(on: boolean) { on ? this.live.start() : this.live.stop(); }
  liveOn = this.live.enabled;
  liveStatus = this.live.status;

  private say(m: string, quiet = false) {
    this.activity.update(a => [{ t: m.split('.')[0], at: Date.now() }, ...a].slice(0, 8));
    if (quiet) return;
    this.toast.set(m); setTimeout(() => this.toast() === m && this.toast.set(''), 4000);
  }
  clearActivity() { this.activity.set([]); }

  private columnFor(boardId: number, status: Status): ApiColumn | undefined {
    return this.columns().find(c => c.boardId === boardId && statusOf(c.slug) === status)
      ?? this.columns().find(c => statusOf(c.slug) === status);
  }

  /** Index the server should store: the position inside the task's own board column. */
  private serverPosition(task: Task, status: Status, visibleIndex: number): number {
    const column = this.tasks().filter(t => t.projectId === task.projectId && t.status === status && t.id !== task.id);
    const visible = this.by(status).filter(t => t.id !== task.id);
    const ref = visible[visibleIndex];
    if (!ref) return column.length;
    const at = column.findIndex(t => t.id === ref.id);
    return at < 0 ? column.length : at;
  }

  move(id: number, status: Status) {
    const task = this.tasks().find(t => t.id === id);
    if (!task || task.status === status) return;
    const column = this.columnFor(task.projectId, status);
    if (!column) { this.say('That column is not on the board any more.'); return; }
    const before = this.tasks();
    const position = this.tasks().filter(t => t.columnId === column.id).length;
    this.tasks.update(l => l.map(t => (t.id === id ? { ...t, status, columnId: column.id } : t)));
    this.live.announce({ type: 'task.moved', taskId: id, status });
    this.api.moveTask(id, column.id, position).subscribe({
      next: () => { this.reload(); this.say(`Moved to ${COLS.find(c => c.id === status)!.label}. Saved to the API.`); },
      error: err => { this.tasks.set(before); this.say(describeError(err)); }
    });
  }

  /** Drag and drop: move to a column and a position inside it. */
  reorder(id: number, status: Status, index: number) {
    const task = this.tasks().find(t => t.id === id);
    if (!task) return;
    const column = this.columnFor(task.projectId, status);
    if (!column) { this.say('That column is not on the board any more.'); return; }
    const changed = task.status !== status;
    const position = this.serverPosition(task, status, index);
    const before = this.tasks();
    this.tasks.update(l => placeInColumn(l, this.by(status), id, status, index));
    if (changed) this.live.announce({ type: 'task.moved', taskId: id, status });
    this.api.moveTask(id, column.id, position).subscribe({
      next: () => {
        this.reload();
        this.say(changed
          ? `Moved to ${COLS.find(c => c.id === status)!.label}. Saved to the API.`
          : 'Reordered. Saved to the API.');
      },
      error: err => { this.tasks.set(before); this.say(describeError(err)); }
    });
  }

  /** A simulated teammate moves one task forward. */
  private pickLive(): LiveMessage | null {
    const open = this.tasks().filter(t => t.status !== 'done');
    if (!open.length) return null;
    const t = open[Math.floor(Math.random() * open.length)];
    const others = this.users().slice(1);
    return {
      type: 'task.moved', taskId: t.id, status: t.status === 'todo' ? 'progress' : 'done',
      by: (others.length ? others : this.users())[0].name, simulated: true
    };
  }
  private onLive(e: LiveMessage) {
    const t = this.tasks().find(x => x.id === e.taskId);
    if (!t || t.status === e.status) return;
    const column = this.columnFor(t.projectId, e.status);
    if (!column) return;
    const before = this.tasks();
    this.tasks.update(l => l.map(x => (x.id === e.taskId ? { ...x, status: e.status, columnId: column.id } : x)));
    this.flash.set(e.taskId); setTimeout(() => this.flash() === e.taskId && this.flash.set(0), 1800);
    const label = COLS.find(c => c.id === e.status)!.label;
    this.say(`${e.by} moved "${t.title}" to ${label}${e.simulated ? ' (simulated teammate)' : ' (from another tab)'}.`, true);
    // A move made by the simulated teammate is a picture, not an edit. Without a session the write
    // would come back 401, and the interceptor answers a 401 on a write by sending the visitor to the
    // sign-in screen - which threw readers off the board about half a minute after they arrived.
    if (!this.auth.signedIn()) return;
    // Keep the database in step with what the board shows.
    this.api.moveTask(e.taskId, column.id, this.tasks().filter(x => x.columnId === column.id).length).subscribe({
      next: () => this.reload(),
      error: () => this.tasks.set(before)
    });
  }

  add(t: { title: string; userId: number; projectId: number; priority: Priority; tag: string; status: Status }) {
    const column = this.columnFor(t.projectId, t.status);
    if (!column) { this.say('That column is not on the board any more.'); return; }
    const label = this.labels().find(l => l.name === t.tag) ?? this.labels().find(l => l.name === 'Feature');
    this.api.createTask({
      title: t.title,
      boardId: t.projectId,
      columnId: column.id,
      assigneeId: t.userId || null,
      priority: t.priority,
      labelIds: label ? [label.id] : []
    }).subscribe({
      next: created => {
        this.tasks.update(l => [mapTask(created), ...l]);
        this.reload();
        this.say('Task added and saved to the API.');
      },
      error: err => this.say(describeError(err))
    });
  }

  update(id: number, patch: Partial<Task>) {
    const before = this.tasks();
    this.tasks.update(l => l.map(t => (t.id === id ? { ...t, ...patch } : t)));
    this.api.updateTask(id, {
      title: patch.title,
      priority: patch.priority,
      assigneeId: patch.userId ?? null
    }).subscribe({
      next: () => { this.reload(); this.say('Saved to the API.'); },
      error: err => { this.tasks.set(before); this.say(describeError(err)); }
    });
  }

  remove(id: number) {
    const before = this.tasks();
    this.tasks.update(l => l.filter(t => t.id !== id));
    this.api.deleteTask(id).subscribe({
      next: () => { this.reload(); this.say('Task deleted from the API.'); },
      error: err => { this.tasks.set(before); this.say(describeError(err)); }
    });
  }

  filtered = computed(() => {
    const q = this.query().trim().toLowerCase(), a = this.assignee(), p = this.priority(), pr = this.project();
    return this.tasks().filter(t =>
      (!q || t.title.toLowerCase().includes(q)) && (!a || t.userId === a) &&
      (!p || t.priority === p) && (!pr || t.projectId === pr));
  });
  by(s: Status) { return this.filtered().filter(t => t.status === s); }
  user(id: number) { return this.users().find(u => u.id === id); }
  proj(id: number) { return this.boards().find(p => p.id === id); }
  count(st: Status) { return this.tasks().filter(t => t.status === st).length; }
  activeFilters = computed(() =>
    (this.search().trim() ? 1 : 0) + (this.assignee() ? 1 : 0) + (this.priority() ? 1 : 0) + (this.project() ? 1 : 0));
  clearFilters() { this.search.set(''); this.assignee.set(0); this.priority.set(''); this.project.set(0); }

  snapshot() {
    return JSON.stringify({
      exportedAt: new Date().toISOString(),
      note: 'The board as it stands in the TaskPro API.',
      tasks: this.tasks()
    }, null, 2);
  }
}
export const initials = (n = '') => n.split(' ').filter(w => !/^(Mr|Mrs|Ms|Dr)\.?$/.test(w)).slice(0, 2).map(w => w[0]).join('');
export const hue = (id: number) => HUES.get(id) ?? 250 + ((id * 37) % 60);
