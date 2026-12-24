import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, TimeoutError, timeout } from 'rxjs';
import { WARM_WAIT_MS } from './wake';

/**
 * Where the API lives. The built app is served by the API itself, so the default
 * relative path is same-origin. Set `window.__TASKPRO_API_BASE__` in index.html to
 * point a separately hosted build at another host, e.g. 'https://taskpro-api.onrender.com/api'.
 */
declare global {
  interface Window { __TASKPRO_API_BASE__?: string }
}
export const API_BASE: string =
  (typeof window !== 'undefined' && window.__TASKPRO_API_BASE__) || '/api';

export interface ApiMember { id: number; name: string; role: string; hue: number }
export interface ApiLabel { id: number; name: string; color: string }
export interface ApiBoard { id: number; name: string; brief: string; position: number; columnCount: number; taskCount: number }
export interface ApiColumn { id: number; boardId: number; name: string; slug: string; color: string; position: number; taskCount: number }
export interface ApiTask {
  id: number; title: string; description: string | null; boardId: number; columnId: number;
  columnSlug: string; assigneeId: number | null; priority: string; position: number;
  createdAt: string; updatedAt: string; labels: ApiLabel[];
}
export interface CreateTaskBody {
  title: string; boardId: number; columnId: number; assigneeId?: number | null;
  priority?: string; labelIds?: number[]; description?: string | null;
}
export interface UpdateTaskBody {
  title?: string; description?: string | null; assigneeId?: number | null;
  priority?: string; labelIds?: number[]; columnId?: number;
}

/** Turns whatever went wrong into one line a person can read. */
export function describeError(err: unknown): string {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) return 'The API is not reachable. Check that it is running, then try again.';
    const body = err.error as { detail?: string; title?: string } | null;
    const detail = body?.detail || body?.title;
    if (detail) return `${detail} (${err.status})`;
    return `The API answered ${err.status} ${err.statusText || ''}`.trim() + '.';
  }
  if (err instanceof TimeoutError) return 'The API took too long to answer.';
  return 'Something went wrong while talking to the API.';
}

@Injectable({ providedIn: 'root' })
export class Api {
  private http = inject(HttpClient);

  /** Milliseconds one request may take before it counts as too slow. */
  private waitMs = WARM_WAIT_MS;

  /**
   * Sets the per-request budget. The store widens it for the first load, because a sleeping
   * free instance takes about fifty seconds to answer, and puts it back once the data arrives.
   */
  setWait(ms: number): void { this.waitMs = ms; }

  private run<T>(req: Observable<T>): Observable<T> {
    return req.pipe(timeout(this.waitMs));
  }

  members(): Observable<ApiMember[]> { return this.run(this.http.get<ApiMember[]>(`${API_BASE}/members`)); }
  boards(): Observable<ApiBoard[]> { return this.run(this.http.get<ApiBoard[]>(`${API_BASE}/boards`)); }
  columns(): Observable<ApiColumn[]> { return this.run(this.http.get<ApiColumn[]>(`${API_BASE}/columns`)); }
  labels(): Observable<ApiLabel[]> { return this.run(this.http.get<ApiLabel[]>(`${API_BASE}/labels`)); }

  tasks(filter: { boardId?: number; assigneeId?: number; priority?: string; q?: string } = {}): Observable<ApiTask[]> {
    let params = new HttpParams();
    if (filter.boardId) params = params.set('boardId', filter.boardId);
    if (filter.assigneeId) params = params.set('assigneeId', filter.assigneeId);
    if (filter.priority) params = params.set('priority', filter.priority);
    if (filter.q) params = params.set('q', filter.q);
    return this.run(this.http.get<ApiTask[]>(`${API_BASE}/tasks`, { params }));
  }

  createTask(body: CreateTaskBody): Observable<ApiTask> {
    return this.run(this.http.post<ApiTask>(`${API_BASE}/tasks`, body));
  }
  updateTask(id: number, body: UpdateTaskBody): Observable<ApiTask> {
    return this.run(this.http.patch<ApiTask>(`${API_BASE}/tasks/${id}`, body));
  }
  moveTask(id: number, columnId: number, position: number): Observable<ApiTask> {
    return this.run(this.http.post<ApiTask>(`${API_BASE}/tasks/${id}/move`, { columnId, position }));
  }
  deleteTask(id: number): Observable<void> {
    return this.run(this.http.delete<void>(`${API_BASE}/tasks/${id}`));
  }
}
