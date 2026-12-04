import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { EMPTY, Subject, catchError, concatMap, debounceTime, distinctUntilChanged, forkJoin, from, retry, startWith, switchMap, tap, timer, Observable } from 'rxjs';
import { TEAM, PROJECTS, Member, assigneeFor, projectFor, titleFor } from './demo';
import { idbDelete, idbGet, idbSet } from './idb';
import { Live, LiveMessage } from './live';
import { applyOrder, placeInColumn } from './order';

export type Status = 'todo' | 'progress' | 'done';
export interface ApiTodo { id: number; userId: number; title: string; completed: boolean }
export type User = Member;
export interface Task {
  id: number; userId: number; projectId: number; title: string;
  status: Status; priority: 'High' | 'Medium' | 'Low'; tag: string;
  edited?: boolean; local?: boolean;
}

const BASE = 'https://jsonplaceholder.typicode.com';
const TAGS = ['Design', 'Bug', 'Feature', 'Research', 'Review', 'Backend'];
const KEY = 'taskpro-local-v2';
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const COLS: { id: Status; label: string; color: string; hint: string }[] = [
  { id: 'todo', label: 'To Do', color: '#7c8cff', hint: 'Not started' },
  { id: 'progress', label: 'In Progress', color: '#ff9a3c', hint: 'Being worked on' },
  { id: 'done', label: 'Done', color: '#2ed6a0', hint: 'Completed' }
];

interface Saved { ov: Record<string, Partial<Task>>; added: Task[]; del: number[]; order: number[]; live?: boolean }

@Injectable({ providedIn: 'root' })
export class Store {
  private http = inject(HttpClient);
  private live = inject(Live);
  loading = signal(true);
  error = signal('');
  tasks = signal<Task[]>([]);
  users = signal<Member[]>(TEAM);
  apiTotal = signal(0);
  search = signal('');
  /** The search box value after a short pause, so filtering does not run on every key. */
  private query = toSignal(toObservable(this.search).pipe(debounceTime(150), distinctUntilChanged()), { initialValue: '' });
  assignee = signal(0);
  project = signal(0);
  priority = signal('');
  me = computed(() => this.users()[0]);
  toast = signal('');
  /** Task id that just changed from a live event, for a short highlight. */
  flash = signal(0);
  private nextId = 1000;
  private loaded = false;
  private refresh$ = new Subject<void>();
  private writes$ = new Subject<Observable<unknown>>();
  private dirty$ = new Subject<void>();

  constructor() {
    // API writes run one at a time and never break the app if the demo API is down.
    this.writes$.pipe(concatMap(req => req.pipe(catchError(() => EMPTY)))).subscribe();
    // Saves to IndexedDB are batched, and the last state always wins.
    this.dirty$.pipe(debounceTime(120), concatMap(() => from(idbSet(KEY, this.state())))).subscribe();
    // Load: API records and saved local changes arrive together. A new refresh cancels the old one.
    this.refresh$.pipe(
      startWith(undefined),
      tap(() => { this.loading.set(true); this.error.set(''); }),
      switchMap(() => forkJoin({
        todos: this.http.get<ApiTodo[]>(`${BASE}/todos`).pipe(retry({ count: 2, delay: (_e, n) => timer(400 * 2 ** n) })),
        saved: from(this.readSaved())
      }).pipe(catchError(() => { this.error.set('Could not load the records from JSONPlaceholder.'); this.loading.set(false); return EMPTY; })))
    ).subscribe(({ todos, saved }) => this.hydrate(todos, saved));
    // Live events: simulated teammates and your other tabs.
    this.live.pick = () => this.pickLive();
    this.live.events$.subscribe(e => this.onLive(e));
  }

  load() {
    if (this.loaded) return; this.loaded = true;
    idbGet<Saved>(KEY).then(s => { if (s?.live === false) return; this.live.start(); });
  }
  fetch() { this.refresh$.next(); }

  /** IndexedDB first. One-time import of the older localStorage copy, if there is one. */
  private async readSaved(): Promise<Saved> {
    const fromDb = await idbGet<Saved>(KEY);
    if (fromDb) return fromDb;
    try {
      const old = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (old) { localStorage.removeItem(KEY); return { ov: old.ov || {}, added: old.added || [], del: old.del || [], order: [] }; }
    } catch { /* ignore unreadable old data */ }
    return { ov: {}, added: [], del: [], order: [] };
  }

  private hydrate(todos: ApiTodo[], saved: Saved) {
    this.apiTotal.set(todos.length);
    const base = todos.filter(t => !saved.del.includes(t.id)).map<Task>(t => ({
      id: t.id,
      userId: assigneeFor(titleFor(t.id), t.id).id,
      projectId: projectFor(t.id).id,
      title: titleFor(t.id),
      status: t.completed ? 'done' : t.id % 2 ? 'todo' : 'progress',
      priority: (['High', 'Medium', 'Low'] as const)[t.id % 3],
      tag: TAGS[t.id % TAGS.length],
      ...(saved.ov[t.id] || {})
    }));
    this.nextId = Math.max(1000, ...saved.added.map(a => a.id + 1));
    this.tasks.set(applyOrder([...saved.added, ...base], saved.order));
    this.loading.set(false);
  }

  private state(): Saved {
    const base = this.tasks().filter(t => !t.local);
    const ov: Saved['ov'] = {};
    base.forEach(t => (ov[t.id] = { status: t.status, title: t.title, userId: t.userId, priority: t.priority, tag: t.tag }));
    const present = new Set(base.map(t => t.id)); const del: number[] = [];
    for (let i = 1; i <= this.apiTotal(); i++) if (!present.has(i)) del.push(i);
    return { ov, added: this.tasks().filter(t => t.local), del, order: this.tasks().map(t => t.id), live: this.live.enabled() };
  }
  /** Save the current board to IndexedDB. */
  private persist() { this.dirty$.next(); }
  setLive(on: boolean) { on ? this.live.start() : this.live.stop(); this.persist(); }
  liveOn = this.live.enabled;
  liveStatus = this.live.status;
  /** Forget everything stored in this browser (used by Reset). */
  async clearSaved() { await idbDelete(KEY); localStorage.removeItem(KEY); }

  activity = signal<{ t: string; at: number }[]>([]);
  private say(m: string, quiet = false) {
    this.activity.update(a => [{ t: m.split('.')[0], at: Date.now() }, ...a].slice(0, 8));
    if (quiet) return;
    this.toast.set(m); setTimeout(() => this.toast() === m && this.toast.set(''), 4000);
  }
  clearActivity() { this.activity.set([]); }

  move(id: number, status: Status) {
    const t0 = this.tasks().find(t => t.id === id);
    if (!t0 || t0.status === status) return;
    this.tasks.update(l => l.map(t => (t.id === id ? { ...t, status } : t))); this.persist();
    if (id < 1000) this.writes$.next(this.http.patch(`${BASE}/todos/${id}`, { completed: status === 'done' }));
    this.live.announce({ type: 'task.moved', taskId: id, status });
    const label = COLS.find(c => c.id === status)!.label;
    this.say(`Moved to ${label}. Saved in this browser only (demo API does not store changes).`);
  }
  /** Drag and drop: move to a column and a position inside it. */
  reorder(id: number, status: Status, index: number) {
    const t0 = this.tasks().find(t => t.id === id);
    if (!t0) return;
    const changed = t0.status !== status;
    this.tasks.update(l => placeInColumn(l, this.by(status), id, status, index)); this.persist();
    if (changed) {
      if (id < 1000) this.writes$.next(this.http.patch(`${BASE}/todos/${id}`, { completed: status === 'done' }));
      this.live.announce({ type: 'task.moved', taskId: id, status });
      this.say(`Moved to ${COLS.find(c => c.id === status)!.label}. Saved in this browser only (demo API does not store changes).`);
    } else {
      this.say('Reordered. Saved in this browser only (demo API does not store changes).');
    }
  }

  /** A simulated teammate moves one task forward. Never touches the API. */
  private pickLive(): LiveMessage | null {
    const open = this.tasks().filter(t => t.status !== 'done');
    if (!open.length) return null;
    const t = open[Math.floor(Math.random() * open.length)];
    return { type: 'task.moved', taskId: t.id, status: t.status === 'todo' ? 'progress' : 'done', by: this.users()[1 + Math.floor(Math.random() * (this.users().length - 1))].name, simulated: true };
  }
  private onLive(e: LiveMessage) {
    const t = this.tasks().find(x => x.id === e.taskId);
    if (!t || t.status === e.status) return;
    this.tasks.update(l => l.map(x => (x.id === e.taskId ? { ...x, status: e.status } : x))); this.persist();
    this.flash.set(e.taskId); setTimeout(() => this.flash() === e.taskId && this.flash.set(0), 1800);
    const label = COLS.find(c => c.id === e.status)!.label;
    this.say(`${e.by} moved "${t.title}" to ${label}${e.simulated ? ' (simulated teammate)' : ' (from another tab)'}.`, true);
  }

  add(t: { title: string; userId: number; projectId: number; priority: Task['priority']; tag: string; status: Status }) {
    const task: Task = { ...t, id: this.nextId++, local: true };
    this.writes$.next(this.http.post(`${BASE}/todos`, { title: t.title, userId: t.userId, completed: false }));
    this.tasks.update(l => [task, ...l]); this.persist();
    this.say('Task added. Saved in this browser only (demo API does not store changes).');
  }
  update(id: number, patch: Partial<Task>) {
    this.tasks.update(l => l.map(t => (t.id === id ? { ...t, ...patch, edited: true } : t))); this.persist();
    if (id < 1000) this.writes$.next(this.http.put(`${BASE}/todos/${id}`, { id, ...patch }));
    this.say('Updated. Saved in this browser only (demo API does not store changes).');
  }
  remove(id: number) {
    this.tasks.update(l => l.filter(t => t.id !== id)); this.persist();
    if (id < 1000) this.writes$.next(this.http.delete(`${BASE}/todos/${id}`));
    this.say('Deleted. Saved in this browser only (demo API does not store changes).');
  }

  filtered = computed(() => {
    const q = this.query().trim().toLowerCase(), a = this.assignee(), p = this.priority(), pr = this.project();
    return this.tasks().filter(t =>
      (!q || t.title.toLowerCase().includes(q)) && (!a || t.userId === a) &&
      (!p || t.priority === p) && (!pr || t.projectId === pr));
  });
  by(s: Status) { return this.filtered().filter(t => t.status === s); }
  user(id: number) { return this.users().find(u => u.id === id); }
  proj(id: number) { return PROJECTS.find(p => p.id === id); }
  count(st: Status) { return this.tasks().filter(t => t.status === st).length; }
  activeFilters = computed(() =>
    (this.search().trim() ? 1 : 0) + (this.assignee() ? 1 : 0) + (this.priority() ? 1 : 0) + (this.project() ? 1 : 0));
  clearFilters() { this.search.set(''); this.assignee.set(0); this.priority.set(''); this.project.set(0); }

  snapshot() {
    return JSON.stringify({
      exportedAt: new Date().toISOString(),
      note: 'Local changes made in TaskPro. JSONPlaceholder does not store writes; this is what this browser holds.',
      tasks: this.tasks()
    }, null, 2);
  }
}
export const initials = (n = '') => n.split(' ').filter(w => !/^(Mr|Mrs|Ms|Dr)\.?$/.test(w)).slice(0, 2).map(w => w[0]).join('');
export const hue = (id: number) => TEAM.find(m => m.id === id)?.hue ?? 250 + ((id * 37) % 60);
