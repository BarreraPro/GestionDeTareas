import { Routes } from '@angular/router';
import { authGuard } from './auth.guard';
// Ajusta la ruta real

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'login',
    pathMatch: 'full',
  },
  {
    path: 'login',
    loadComponent: () =>
      import('./login/login/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'signup',
    loadComponent: () =>
      import('./signup/signup/signup.component').then((m) => m.SignupComponent),
  },
  {
    path: 'tareas',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./pages/tareas/tareas.component').then((m) => m.TareasComponent),
  },
  {
    path: '**',
    redirectTo: 'login',
  },
];
