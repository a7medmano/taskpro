import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, TimeoutError, catchError, throwError, timeout } from 'rxjs';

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

/**
 * The reference a person can quote when they say "it broke": the API's request id, read from the
 * X-Request-Id header, or from the problem document's traceId when a proxy has dropped the header.
 * Both are the same value the API logged, so one quote finds one log line.
 */
export function referenceOf(err: unknown): string | null {
  if (!(err instanceof HttpErrorResponse)) return null;
  const header = err.headers?.get('X-Request-Id');
  if (header) return header;
  const body = err.error as { traceId?: string } | null;
  return body?.traceId || null;
}

/** Turns whatever went wrong into one line a person can read, ending with the reference. */
export function describeError(err: unknown): string {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) return 'The API is not reachable. Check that it is running, then try again.';
    const body = err.error as { detail?: string; title?: string } | null;
    const detail = body?.detail || body?.title;
    const reference = referenceOf(err);
    // One line in the console with the same id, so the tab's console and the API's log meet on it.
    if (typeof console !== 'undefined') {
      console.warn(`[api] ${err.status} ${err.url ?? ''} reference=${reference ?? 'none'}`);
    }
    const suffix = reference ? ` \u00b7 ref ${reference}` : '';
    if (detail) return `${detail} (${err.status})${suffix}`;
    return `The API answered ${err.status} ${err.statusText || ''}`.trim() + '.' + suffix;
  }
  if (err instanceof TimeoutError) return 'The API took too long to answer.';
  return 'Something went wrong while talking to the API.';
}

@Injectable({ providedIn: 'root' })
export class Api {
  private http = inject(HttpClient);

  private run<T>(req: Observable<T>): Observable<T> {
    return req.pipe(
      timeout(15000),
      catchError((err: unknown) => throwError(() => err))
    );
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
