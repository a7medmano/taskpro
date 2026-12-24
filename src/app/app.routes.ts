import { Routes } from '@angular/router';

/** Every route names itself, so a shared link shows the page rather than the app's default title. */
export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  { path: 'signin', loadComponent: () => import('./pages/signin').then(m => m.Signin), title: 'Sign in — TaskPro' },
  { path: 'dashboard', loadComponent: () => import('./pages/dashboard').then(m => m.Dashboard), title: 'Dashboard — TaskPro' },
  { path: 'tasks', loadComponent: () => import('./pages/tasks').then(m => m.Tasks), title: 'Tasks — TaskPro' },
  { path: 'task/:id', loadComponent: () => import('./pages/detail').then(m => m.Detail), title: 'Task — TaskPro' },
  { path: 'projects', loadComponent: () => import('./pages/projects').then(m => m.Projects), title: 'Projects — TaskPro' },
  { path: 'calendar', loadComponent: () => import('./pages/calendar').then(m => m.Calendar), title: 'Calendar — TaskPro' },
  { path: 'settings', loadComponent: () => import('./pages/settings').then(m => m.Settings), title: 'Settings — TaskPro' },
  { path: 'team', loadComponent: () => import('./pages/team').then(m => m.Team), title: 'Team — TaskPro' },
  { path: '**', redirectTo: 'dashboard' }
];
