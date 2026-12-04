import { Component, HostListener, inject, signal } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive, Router } from '@angular/router';
import { Store, initials, hue } from './store';
import { Icon } from './ui/icon';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Icon],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App {
  s = inject(Store);
  private router = inject(Router);
  initials = initials; hue = hue;

  nav = [
    { l: 'Dashboard', p: '/dashboard', i: 'dashboard' },
    { l: 'My Tasks', p: '/tasks', i: 'board' },
    { l: 'Projects', p: '/projects', i: 'folder' },
    { l: 'Team', p: '/team', i: 'users' },
    { l: 'Calendar', p: '/calendar', i: 'calendar' }
  ];
  tabs = this.nav;
  bell = signal(false);
  menu = signal(false);

  constructor() { this.s.load(); }

  onSearch(v: string) {
    this.s.search.set(v);
    if (v.trim() && !this.router.url.startsWith('/tasks')) this.router.navigate(['/tasks']);
  }
  clearSearch() { this.s.search.set(''); }

  @HostListener('document:keydown.escape')
  closeAll() { this.bell.set(false); this.menu.set(false); }
}
