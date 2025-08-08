// auth.guard.ts
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './services/auth.service';
import { firstValueFrom, filter } from 'rxjs';

export const authGuard: CanActivateFn = async (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  // 🔁 Esperar a que Firebase termine de inicializar
  await firstValueFrom(
    authService.isAuthInitialized$.pipe(filter((ready) => ready))
  );

  const user = authService.getCurrentUser();

  if (user && user.emailVerified) {
    return true;
  } else {
    await router.navigate(['/login'], {
      queryParams: { returnUrl: state.url },
      replaceUrl: true,
    });
    return false;
  }
};
