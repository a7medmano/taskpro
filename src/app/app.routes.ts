import { Routes } from '@angular/router';
export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  { path: 'signin', loadComponent: () => import('./pages/signin').then(m => m.Signin), title: 'Sign in' },
  { path: 'dashboard', loadComponent: () => import('./pages/dashboard').then(m => m.Dashboard) },
  { path: 'tasks', loadComponent: () => import('./pages/tasks').then(m => m.Tasks) },
  { path: 'task/:id', loadComponent: () => import('./pages/detail').then(m => m.Detail) },
  { path: 'projects', loadComponent: () => import('./pages/projects').then(m => m.Projects) },
  { path: 'calendar', loadComponent: () => import('./pages/calendar').then(m => m.Calendar) },
  { path: 'settings', loadComponent: () => import('./pages/settings').then(m => m.Settings) },
  { path: 'team', loadComponent: () => import('./pages/team').then(m => m.Team) },
  { path: '**', redirectTo: 'dashboard' }
];
