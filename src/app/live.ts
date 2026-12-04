import { Injectable, NgZone, OnDestroy, inject, signal } from '@angular/core';
import { Observable, Subject } from 'rxjs';

/** Message shape on the simulated socket. */
export interface LiveMessage {
  type: 'task.moved';
  taskId: number;
  status: 'todo' | 'progress' | 'done';
  by: string;
  simulated: boolean;
}
export type LiveStatus = 'connecting' | 'open' | 'reconnecting' | 'off';

/** Reconnect delay: 1s, 2s, 4s ... capped at 15s. */
export const backoff = (attempt: number) => Math.min(15000, 1000 * 2 ** Math.max(0, attempt));

/**
 * A WebSocket-shaped object that lives entirely in the browser. There is no server:
 * a timer plays the part of teammates, and it drops the connection now and then so the
 * reconnect path is exercised. Same surface as the real thing (onopen, onmessage, onclose, send, close).
 */
export class SimulatedSocket {
  onopen: (() => void) | null = null;
  onmessage: ((m: { data: string }) => void) | null = null;
  onclose: (() => void) | null = null;
  readyState: 0 | 1 | 3 = 0;
  private timers: ReturnType<typeof setTimeout>[] = [];
  constructor(private next: () => LiveMessage | null, private every: [number, number] = [18000, 32000], private dropChance = 0.18) {
    this.later(() => { this.readyState = 1; this.onopen?.(); this.tick(); }, 600);
  }
  private later(fn: () => void, ms: number) { this.timers.push(setTimeout(fn, ms)); }
  private tick() {
    if (this.readyState !== 1) return;
    const [a, b] = this.every;
    this.later(() => {
      if (this.readyState !== 1) return;
      if (Math.random() < this.dropChance) return this.close();
      const m = this.next();
      if (m) this.onmessage?.({ data: JSON.stringify(m) });
      this.tick();
    }, a + Math.random() * (b - a));
  }
  send(_data: string) { /* nothing listens: there is no server */ }
  close() {
    if (this.readyState === 3) return;
    this.readyState = 3;
    this.timers.forEach(clearTimeout);
    this.onclose?.();
  }
}

/**
 * Live updates service. Wraps the socket in RxJS, reconnects with exponential backoff,
 * and mirrors your own moves to other open tabs of the app through BroadcastChannel (that part is real).
 * Everything that comes from the socket is labelled simulated.
 */
@Injectable({ providedIn: 'root' })
export class Live implements OnDestroy {
  private zone = inject(NgZone);
  status = signal<LiveStatus>('off');
  enabled = signal(false);
  private events = new Subject<LiveMessage>();
  readonly events$: Observable<LiveMessage> = this.events.asObservable();
  private sock: SimulatedSocket | null = null;
  private attempt = 0;
  private retry?: ReturnType<typeof setTimeout>;
  private bc: BroadcastChannel | null = null;
  /** Supplied by the store: picks a plausible teammate move. */
  pick: () => LiveMessage | null = () => null;

  constructor() {
    if (typeof BroadcastChannel !== 'undefined') {
      this.bc = new BroadcastChannel('taskpro-live');
      this.bc.onmessage = e => this.zone.run(() => this.events.next({ ...e.data, simulated: false, by: 'Another tab' }));
    }
  }
  /** Tell other tabs about a change made in this one. */
  announce(m: Omit<LiveMessage, 'simulated' | 'by'>) { this.bc?.postMessage({ ...m, type: 'task.moved' }); }

  start() {
    if (this.enabled()) return;
    this.enabled.set(true); this.attempt = 0; this.connect();
  }
  stop() {
    this.enabled.set(false); this.status.set('off');
    clearTimeout(this.retry);
    if (this.sock) { this.sock.onclose = null; this.sock.close(); this.sock = null; }
  }
  toggle() { this.enabled() ? this.stop() : this.start(); }

  private connect() {
    this.status.set(this.attempt ? 'reconnecting' : 'connecting');
    this.zone.runOutsideAngular(() => {
      const s = new SimulatedSocket(() => this.pick());
      s.onopen = () => this.zone.run(() => { this.attempt = 0; this.status.set('open'); });
      s.onmessage = e => this.zone.run(() => this.events.next(JSON.parse(e.data)));
      s.onclose = () => this.zone.run(() => {
        if (!this.enabled()) return;
        this.status.set('reconnecting');
        this.retry = setTimeout(() => { this.attempt++; this.connect(); }, backoff(this.attempt));
      });
      this.sock = s;
    });
  }
  ngOnDestroy() { this.stop(); this.bc?.close(); }
}
