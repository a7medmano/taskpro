import { Component } from '@angular/core';
import { Board } from '../board';

@Component({
  selector: 'app-tasks',
  imports: [Board],
  template: `
  <div class="page-head">
    <p class="eyebrow">Board</p>
    <h1>My tasks</h1>
    <p class="sub">Filter by person or priority, search from the top bar, then open a task for its detail.</p>
  </div>
  <app-board />`
})
export class Tasks {}
