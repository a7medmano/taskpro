import { Component, inject, signal } from '@angular/core';
import { Store, initials } from '../store';
import { Icon } from '../ui/icon';

@Component({
  selector: 'app-settings',
  imports: [Icon],
  template: `
  <div class="page-head">
    <p class="eyebrow">Account</p>
    <h1>Settings</h1>
    <p class="sub">A demo workspace, so there is no sign-in. Everything you change on a task lives in this browser.</p>
  </div>

  <div class="g">
    <section class="card">
      <h2>Signed in as</h2>
      @if (s.me(); as u) {
        <div class="prof">
          <span class="av lg" [style.--h]="u.hue">{{ initials(u.name) }}</span>
          <div class="prof-t">
            <b>{{ u.name }}</b>
            <span class="role">{{ u.role }}</span>
          </div>
        </div>
        <p class="note">First person on the demo team. The name and role are part of the TaskPro demo set, not an account you can change.</p>
      }
    </section>

    <section class="card">
      <h2>Your changes</h2>
      <p class="body">JSONPlaceholder accepts create, update and delete requests but does not store them. TaskPro keeps what you change, including the order of cards, in this browser's IndexedDB, on top of the records it loads.</p>
      <div class="nums">
        <div><b>{{ s.tasks().length }}</b><span class="eyebrow">Tasks on the board</span></div>
        <div><b>{{ local() }}</b><span class="eyebrow">Added here</span></div>
      </div>
      <div class="act">
        <button class="btn btn-ghost btn-sm" (click)="exportJson()"><app-icon name="download" [size]="15" /> Download JSON</button>
        @if (!confirm()) {
          <button class="btn btn-danger btn-sm" (click)="confirm.set(true)">Reset changes</button>
        } @else {
          <button class="btn btn-danger btn-sm" (click)="reset()">Yes, reset and reload</button>
          <button class="btn btn-quiet btn-sm" (click)="confirm.set(false)">Cancel</button>
        }
      </div>
      <div class="live-row">
        <div>
          <b>Live updates <span class="pill der">simulated</span></b>
          <p class="note">Status: {{ liveText() }}. A made-up teammate moves a card every 20 to 30 seconds. Nothing is sent anywhere.</p>
        </div>
        <button class="btn btn-quiet btn-sm" (click)="s.setLive(!s.liveOn())" [attr.aria-pressed]="s.liveOn()">{{ s.liveOn() ? 'Turn off' : 'Turn on' }}</button>
      </div>
      @if (confirm()) { <p class="note warn">This clears every move, edit and task you added in this browser.</p> }
    </section>

    <section class="card">
      <h2>What comes from where</h2>
      <dl class="src">
        <div><dt>From the API</dt><dd>{{ s.apiTotal() }} records from /todos, and whether each one is completed.</dd></div>
        <div><dt>Demo set</dt><dd>Task titles, the six people, the eight projects and their briefs, and the comments. Written for TaskPro and mapped to records by id.</dd></div>
        <div><dt>Derived</dt><dd>Priority, tag, the To Do / In Progress split, project membership and calendar due dates, all computed from the record id.</dd></div>
        <div><dt>Simulated</dt><dd>Live updates. There is no server: a timer in the browser plays the part of teammates moving tasks over a socket. Moves you make show up in your other open tabs for real.</dd></div>
        <div><dt>Stored here</dt><dd>Moves, card order, edits, deletions and new tasks, in IndexedDB only.</dd></div>
      </dl>
      <p class="note">Data source: <a class="link" href="https://jsonplaceholder.typicode.com" target="_blank" rel="noopener noreferrer">jsonplaceholder.typicode.com</a></p>
    </section>
  </div>`,
  styles: `
  .g{display:grid;grid-template-columns:1fr;gap:14px;align-items:start}
  section{display:flex;flex-direction:column;gap:12px}
  .prof{display:flex;gap:14px;align-items:center;min-width:0}
  .prof-t{display:flex;flex-direction:column;gap:3px;min-width:0}
  .prof-t b{font-family:var(--font-display);font-size:var(--fs-md)}
  .role{color:var(--acc-2);font-size:var(--fs-xs);font-weight:600}
  .note{color:var(--mut-2);font-size:var(--fs-xs);line-height:1.55}
  .note.warn{color:#c2185b}
  .body{color:var(--fg-2);font-size:var(--fs-sm);line-height:1.6}
  .nums{display:flex;gap:28px}
  .nums>div{display:flex;flex-direction:column;gap:2px}
  .nums b{font-family:var(--font-display);font-size:28px;font-weight:800;line-height:1;letter-spacing:-.03em}
  .act{display:flex;gap:8px;flex-wrap:wrap}
  .live-row{display:flex;gap:12px;align-items:center;justify-content:space-between;border-top:1px solid var(--line-2);padding-top:12px}
  .live-row b{font-size:var(--fs-sm);display:flex;gap:8px;align-items:center;flex-wrap:wrap}
  .live-row .note{margin-top:4px}
  .src{display:flex;flex-direction:column;gap:10px;margin:0}
  .src div{display:flex;flex-direction:column;gap:2px}
  dt{font-size:var(--fs-micro);letter-spacing:.1em;text-transform:uppercase;color:var(--acc-2);font-weight:700}
  dd{margin:0;color:var(--mut);font-size:var(--fs-sm);line-height:1.55}
  @media (min-width:760px){.g{grid-template-columns:repeat(2,1fr)}section:last-child{grid-column:1/-1}}
  @media (min-width:1080px){.g{grid-template-columns:repeat(3,1fr)}section:last-child{grid-column:auto}}`
})
export class Settings {
  s = inject(Store); initials = initials; confirm = signal(false);
  liveText() { return ({ off: 'off', connecting: 'connecting', open: 'connected', reconnecting: 'reconnecting' } as const)[this.s.liveStatus()]; }
  local() { return this.s.tasks().filter(t => t.local).length; }
  async reset() { await this.s.clearSaved(); location.reload(); }
  exportJson() {
    const blob = new Blob([this.s.snapshot()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'taskpro-changes.json';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
