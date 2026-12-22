import { Component, computed, inject } from '@angular/core';
import { Store } from '../store';
import { Board } from '../board';
import { Icon } from '../ui/icon';

@Component({
  selector: 'app-dashboard',
  imports: [Board, Icon],
  template: `
  <div class="page-head">
    <p class="eyebrow">Workspace</p>
    <h1>Dashboard</h1>
    <p class="sub">Every task in the workspace, sorted into columns. Drag a card, or use the menu on the card.</p>
  </div>

  <div class="stats">
    <div class="stat">
      <div class="ic"><app-icon name="board" [size]="18" /></div>
      <div class="txt"><b>{{ s.loading() ? '—' : total() }}</b><span class="eyebrow">Tasks loaded</span>
        <small>from /api/tasks · {{ s.apiTotal() }} records</small></div>
    </div>
    <div class="stat">
      <div class="ic prog"><app-icon name="clock" [size]="18" /></div>
      <div class="txt"><b>{{ s.loading() ? '—' : s.count('progress') }}</b><span class="eyebrow">In progress</span>
        <small>{{ pct('progress') }}% of loaded tasks · from the API</small></div>
    </div>
    <div class="stat">
      <div class="ic done"><app-icon name="check-circle" [size]="18" /></div>
      <div class="txt"><b>{{ s.loading() ? '—' : s.count('done') }}</b><span class="eyebrow">Completed</span>
        <small>{{ pct('done') }}% · the Done column in the API</small></div>
    </div>
  </div>

  <app-board />`,
  styles: `
  .stats{display:grid;grid-template-columns:1fr;gap:10px;margin-bottom:20px}
  .stat{
    display:flex;align-items:center;gap:14px;
    background:var(--card);border:1px solid var(--line);border-radius:var(--r-lg);
    padding:14px 16px;transition:border-color .25s,transform .25s var(--ease),box-shadow .25s;
  }
  .stat:hover{border-color:rgba(74,99,255,.45);transform:translateY(-2px);box-shadow:var(--sh-2)}
  .ic{
    width:38px;height:38px;border-radius:var(--r-sm);display:grid;place-items:center;flex:none;
    background:var(--acc-soft);color:var(--acc-2);border:1px solid var(--acc-line);
  }
  .ic.prog{background:rgba(255,154,60,.12);color:#b26a00;border-color:rgba(255,154,60,.3)}
  .ic.done{background:rgba(46,214,160,.1);color:#0f8a5f;border-color:rgba(46,214,160,.28)}
  .txt{display:flex;flex-direction:column;gap:2px;min-width:0}
  .txt b{
    font-family:var(--font-display);font-size:30px;font-weight:800;line-height:1;
    letter-spacing:-.03em;font-variant-numeric:tabular-nums;
  }
  .txt small{color:var(--mut);font-size:var(--fs-xs);line-height:1.4}

  @media (min-width:760px){
    .stats{grid-template-columns:repeat(3,1fr);gap:14px}
    .stat{flex-direction:column;align-items:flex-start;gap:12px;padding:18px}
    .txt b{font-size:38px}
  }
  @media (min-width:1080px){
    .stat{padding:20px}
    .txt b{font-size:42px}
  }`
})
export class Dashboard {
  s = inject(Store);
  total = computed(() => this.s.tasks().length);
  pct(st: string) { return this.total() ? Math.round(this.s.tasks().filter(t => t.status === st).length / this.total() * 100) : 0; }
}
