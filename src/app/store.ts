import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { TEAM, PROJECTS, Member, assigneeFor, projectFor, titleFor } from './demo';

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
  { id: 'todo', label: 'To Do', color: '#8b93ff', hint: 'Not started' },
  { id: 'progress', label: 'In Progress', color: '#f5b350', hint: 'Being worked on' },
  { id: 'done', label: 'Done', color: '#4ade9f', hint: 'Completed' }
];

@Injectable({ providedIn: 'root' })
export class Store {
  private http = inject(HttpClient);
  loading = signal(true);
  error = signal('');
  tasks = signal<Task[]>([]);
  users = signal<Member[]>(TEAM);
  apiTotal = signal(0);
  search = signal('');
  assignee = signal(0);
  project = signal(0);
  priority = signal('');
  me = computed(() => this.users()[0]);
  toast = signal('');
  private nextId = 1000;
  private loaded = false;

  load() {
    if (this.loaded) return; this.loaded = true; this.fetch();
  }
  fetch() {
    this.loading.set(true); this.error.set('');
    this.http.get<ApiTodo[]>(`${BASE}/todos`).subscribe({
      next: todos => {
        this.apiTotal.set(todos.length);
        let ov: Record<string, Partial<Task>> = {}; let added: Task[] = []; let del: number[] = [];
        try { const s = JSON.parse(localStorage.getItem(KEY) || '{}'); ov = s.ov || {}; added = s.added || []; del = s.del || []; } catch {}
        const base = todos.filter(t => !del.includes(t.id)).map<Task>(t => ({
          id: t.id,
          userId: assigneeFor(titleFor(t.id), t.id).id,
          projectId: projectFor(t.id).id,
          title: titleFor(t.id),
          status: t.completed ? 'done' : t.id % 2 ? 'todo' : 'progress',
          priority: (['High', 'Medium', 'Low'] as const)[t.id % 3],
          tag: TAGS[t.id % TAGS.length],
          ...(ov[t.id] || {})
        }));
        this.nextId = Math.max(1000, ...added.map(a => a.id + 1));
        this.tasks.set([...added, ...base]);
        this.loading.set(false);
      },
      error: () => { this.error.set('Could not load the records from JSONPlaceholder.'); this.loading.set(false); }
    });
  }

  /** Send the write to the API (it accepts but does not store it), then keep it locally. */
  private persist() {
    const base = this.tasks().filter(t => !t.local);
    const ov: Record<string, Partial<Task>> = {};
    base.forEach(t => (ov[t.id] = { status: t.status, title: t.title, userId: t.userId, priority: t.priority, tag: t.tag }));
    const present = new Set(base.map(t => t.id)); const del: number[] = [];
    for (let i = 1; i <= this.apiTotal(); i++) if (!present.has(i)) del.push(i);
    localStorage.setItem(KEY, JSON.stringify({ ov, added: this.tasks().filter(t => t.local), del }));
  }
  activity = signal<{ t: string; at: number }[]>([]);
  private say(m: string) {
    this.activity.update(a => [{ t: m.split('.')[0], at: Date.now() }, ...a].slice(0, 8));
    this.toast.set(m); setTimeout(() => this.toast() === m && this.toast.set(''), 4000);
  }
  clearActivity() { this.activity.set([]); }

  move(id: number, status: Status) {
    const t0 = this.tasks().find(t => t.id === id);
    if (!t0 || t0.status === status) return;
    this.tasks.update(l => l.map(t => (t.id === id ? { ...t, status } : t))); this.persist();
    if (id < 1000) this.http.patch(`${BASE}/todos/${id}`, { completed: status === 'done' }).subscribe();
    const label = COLS.find(c => c.id === status)!.label;
    this.say(`Moved to ${label}. Saved in this browser only (demo API does not store changes).`);
  }
  add(t: { title: string; userId: number; projectId: number; priority: Task['priority']; tag: string; status: Status }) {
    const task: Task = { ...t, id: this.nextId++, local: true };
    this.http.post(`${BASE}/todos`, { title: t.title, userId: t.userId, completed: false }).subscribe();
    this.tasks.update(l => [task, ...l]); this.persist();
    this.say('Task added. Saved in this browser only (demo API does not store changes).');
  }
  update(id: number, patch: Partial<Task>) {
    this.tasks.update(l => l.map(t => (t.id === id ? { ...t, ...patch, edited: true } : t))); this.persist();
    if (id < 1000) this.http.put(`${BASE}/todos/${id}`, { id, ...patch }).subscribe();
    this.say('Updated. Saved in this browser only (demo API does not store changes).');
  }
  remove(id: number) {
    this.tasks.update(l => l.filter(t => t.id !== id)); this.persist();
    if (id < 1000) this.http.delete(`${BASE}/todos/${id}`).subscribe();
    this.say('Deleted. Saved in this browser only (demo API does not store changes).');
  }

  filtered = computed(() => {
    const q = this.search().trim().toLowerCase(), a = this.assignee(), p = this.priority(), pr = this.project();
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
