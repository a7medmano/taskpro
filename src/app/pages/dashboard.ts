import { Component, computed, inject } from '@angular/core';
import { Store } from '../store';
import { Board } from '../board';
import { Icon } from '../ui/icon';
import { ui } from '../ui/classes';

@Component({
  selector: 'app-dashboard',
  imports: [Board, Icon],
  template: `
  <div [class]="ui.pageHead">
    <p [class]="ui.eyebrow">Workspace</p>
    <h1 [class]="ui.pageTitle">Dashboard</h1>
    <p [class]="ui.pageSub">Every task in the workspace, sorted into columns. Drag a card, or use the menu on the card.</p>
  </div>

  <div class="mb-5 grid grid-cols-1 gap-[10px] sm:grid-cols-3 sm:gap-[14px]">
    <div class="flex items-center gap-[14px] rounded-lg border border-line bg-card px-4 py-[14px] transition-[border-color,transform,box-shadow] duration-[250ms] ease-brand hover:-translate-y-[2px] hover:border-[rgba(74,99,255,.45)] hover:shadow-2 sm:flex-col sm:items-start sm:gap-3 sm:p-[18px] lg:p-5">
      <div class="grid h-[38px] w-[38px] flex-none place-items-center rounded-sm border border-acc-line bg-acc-soft text-acc-2"><app-icon name="board" [size]="18" /></div>
      <div class="flex min-w-0 flex-col gap-[2px]">
        <b class="font-display text-[30px] font-extrabold leading-none tracking-[-.03em] tabular-nums sm:text-[38px] lg:text-[42px]">{{ s.loading() ? '—' : total() }}</b>
        <span [class]="ui.eyebrow">Tasks loaded</span>
        <small class="text-xs leading-[1.4] text-mut">{{ s.apiTotal() }} records in the workspace</small>
      </div>
    </div>
    <div class="flex items-center gap-[14px] rounded-lg border border-line bg-card px-4 py-[14px] transition-[border-color,transform,box-shadow] duration-[250ms] ease-brand hover:-translate-y-[2px] hover:border-[rgba(74,99,255,.45)] hover:shadow-2 sm:flex-col sm:items-start sm:gap-3 sm:p-[18px] lg:p-5">
      <div class="grid h-[38px] w-[38px] flex-none place-items-center rounded-sm border border-[rgba(255,154,60,.3)] bg-[rgba(255,154,60,.12)] text-warn"><app-icon name="clock" [size]="18" /></div>
      <div class="flex min-w-0 flex-col gap-[2px]">
        <b class="font-display text-[30px] font-extrabold leading-none tracking-[-.03em] tabular-nums sm:text-[38px] lg:text-[42px]">{{ s.loading() ? '—' : s.count('progress') }}</b>
        <span [class]="ui.eyebrow">In progress</span>
        <small class="text-xs leading-[1.4] text-mut">{{ pct('progress') }}% of the tasks loaded</small>
      </div>
    </div>
    <div class="flex items-center gap-[14px] rounded-lg border border-line bg-card px-4 py-[14px] transition-[border-color,transform,box-shadow] duration-[250ms] ease-brand hover:-translate-y-[2px] hover:border-[rgba(74,99,255,.45)] hover:shadow-2 sm:flex-col sm:items-start sm:gap-3 sm:p-[18px] lg:p-5">
      <div class="grid h-[38px] w-[38px] flex-none place-items-center rounded-sm border border-[rgba(46,214,160,.28)] bg-[rgba(46,214,160,.1)] text-ok"><app-icon name="check-circle" [size]="18" /></div>
      <div class="flex min-w-0 flex-col gap-[2px]">
        <b class="font-display text-[30px] font-extrabold leading-none tracking-[-.03em] tabular-nums sm:text-[38px] lg:text-[42px]">{{ s.loading() ? '—' : s.count('done') }}</b>
        <span [class]="ui.eyebrow">Completed</span>
        <small class="text-xs leading-[1.4] text-mut">{{ pct('done') }}% · in the Done column</small>
      </div>
    </div>
  </div>

  <app-board />`
})
export class Dashboard {
  s = inject(Store);
  ui = ui;
  total = computed(() => this.s.tasks().length);
  pct(st: string) { return this.total() ? Math.round(this.s.tasks().filter(t => t.status === st).length / this.total() * 100) : 0; }
}
