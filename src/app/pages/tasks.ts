import { Component } from '@angular/core';
import { Board } from '../board';
import { ui } from '../ui/classes';

@Component({
  selector: 'app-tasks',
  imports: [Board],
  template: `
  <div [class]="ui.pageHead">
    <p [class]="ui.eyebrow">Board</p>
    <h1 [class]="ui.pageTitle">My tasks</h1>
    <p [class]="ui.pageSub">Filter by person or priority, search from the top bar, then open a task for its detail.</p>
  </div>
  <app-board />`
})
export class Tasks { ui = ui; }
