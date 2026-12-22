import { Component, inject } from '@angular/core';
import { Store, initials } from '../store';
import { Icon } from '../ui/icon';

@Component({
  selector: 'app-settings',
  imports: [Icon],
  template: `
  <div class="page-head">
    <p class="eyebrow">Account</p>
    <h1>Settings</h1>
    <p class="sub">A sample workspace, so there is no sign-in. Every change you make on a task is saved to the API.</p>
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
        <p class="note">The first member the API returns. There is no sign-in yet, so this is not an account you can change.</p>
      }
    </section>

    <section class="card">
      <h2>Your changes</h2>
      <p class="body">Moves, reorders, edits, new tasks and deletes go straight to the TaskPro API and are stored in its Postgres database. The browser keeps no copy: a reload shows what the server has.</p>
      <div class="nums">
        <div><b>{{ s.tasks().length }}</b><span class="eyebrow">Tasks on the board</span></div>
        <div><b>{{ s.boards().length }}</b><span class="eyebrow">Boards</span></div>
      </div>
      <div class="act">
        <button class="btn btn-ghost btn-sm" (click)="exportJson()"><app-icon name="download" [size]="15" /> Download JSON</button>
        <button class="btn btn-quiet btn-sm" (click)="s.fetch()">Reload from the API</button>
      </div>
      <div class="live-row">
        <div>
          <b>Live updates <span class="pill der">simulated</span></b>
          <p class="note">Status: {{ liveText() }}. A made-up teammate moves a card every 20 to 30 seconds, and the move is saved to the API like any other.</p>
        </div>
        <button class="btn btn-quiet btn-sm" (click)="s.setLive(!s.liveOn())" [attr.aria-pressed]="s.liveOn()">{{ s.liveOn() ? 'Turn off' : 'Turn on' }}</button>
      </div>
    </section>

    <section class="card">
      <h2>What comes from where</h2>
      <dl class="src">
        <div><dt>From the API</dt><dd>{{ s.apiTotal() }} tasks, {{ s.boards().length }} boards with their columns, {{ s.users().length }} people and the labels, from the TaskPro API.</dd></div>
        <div><dt>Stored</dt><dd>Moves, card order, edits, new tasks and deletes, in the API's Postgres database.</dd></div>
        <div><dt>Seeded</dt><dd>The boards, people and tasks were seeded into that database for this demo. The comments on a task are written sample content.</dd></div>
        <div><dt>Derived</dt><dd>Calendar dates, which the API does not store yet.</dd></div>
        <div><dt>Simulated</dt><dd>Live updates. A timer in the browser plays the part of a teammate moving cards; the moves it makes are saved like yours. Moves you make show up in your other open tabs for real.</dd></div>
      </dl>
      <p class="note">Data source: <a class="link" href="/swagger" target="_blank" rel="noopener noreferrer">the TaskPro API (Swagger)</a></p>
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
  s = inject(Store); initials = initials;
  liveText() { return ({ off: 'off', connecting: 'connecting', open: 'connected', reconnecting: 'reconnecting' } as const)[this.s.liveStatus()]; }
  exportJson() {
    const blob = new Blob([this.s.snapshot()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'taskpro-changes.json';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
