import { Component, input } from '@angular/core';

/** Stroke icons drawn on a 24x24 grid, currentColor, 1.8 stroke. */
const P: Record<string, string[]> = {
  dashboard: ['M3 3h7v7H3z', 'M14 3h7v7h-7z', 'M14 14h7v7h-7z', 'M3 14h7v7H3z'],
  board: ['M4 4h5v16H4z', 'M15 4h5v10h-5z', 'M9.5 4h5v6h-5z'],
  folder: ['M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z'],
  users: ['M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2', 'M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0', 'M22 21v-2a4 4 0 0 0-3-3.87', 'M16 3.13a4 4 0 0 1 0 7.75'],
  calendar: ['M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z', 'M16 3v4', 'M8 3v4', 'M3 11h18'],
  settings: ['M4 21v-6', 'M4 11V3', 'M12 21v-9', 'M12 8V3', 'M20 21v-5', 'M20 12V3', 'M1.5 15h5', 'M9.5 8h5', 'M17.5 16h5'],
  search: ['M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z', 'M20.5 20.5l-4.2-4.2'],
  bell: ['M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9', 'M13.7 21a2 2 0 0 1-3.4 0'],
  plus: ['M12 5v14', 'M5 12h14'],
  'chev-left': ['M15 18l-6-6 6-6'],
  'chev-right': ['M9 18l6-6-6-6'],
  'arrow-left': ['M19 12H5', 'M12 19l-7-7 7-7'],
  'arrow-right': ['M5 12h14', 'M12 5l7 7-7 7'],
  trash: ['M3 6h18', 'M8 6V4h8v2', 'M19 6l-1 14H6L5 6'],
  check: ['M20 6L9 17l-5-5'],
  x: ['M18 6L6 18', 'M6 6l12 12'],
  download: ['M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4', 'M7 10l5 5 5-5', 'M12 15V3'],
  clock: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M12 7v5l3 2'],
  alert: ['M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z', 'M12 8v5', 'M12 16.5h.01'],
  filter: ['M4 6h16', 'M7 12h10', 'M10 18h4'],
  spark: ['M12 3l1.9 5.6L19.5 10l-5.6 1.9L12 17.5l-1.9-5.6L4.5 10l5.6-1.4z'],
  info: ['M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z', 'M12 11v5', 'M12 7.5h.01'],
  grid: ['M3 9h18', 'M3 15h18', 'M9 3v18', 'M15 3v18'],
  'check-circle': ['M21 11.1V12a9 9 0 1 1-5.3-8.2', 'M21 5l-9 9-3-3'],
  'circle': ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z'],
  'dot': ['M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z'],
};

@Component({
  selector: 'app-icon',
  template: `<svg [attr.width]="size()" [attr.height]="size()" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    [attr.stroke-width]="weight()" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
    @for (d of paths(); track d) { <path [attr.d]="d" /> }
  </svg>`,
  styles: `:host{display:inline-flex;flex:none;line-height:0}`
})
export class Icon {
  name = input.required<string>();
  size = input(18);
  weight = input(1.8);
  paths = () => P[this.name()] ?? P['dot'];
}
