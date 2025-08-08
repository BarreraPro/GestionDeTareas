import { Injectable } from '@angular/core';
import {
  Auth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendEmailVerification,
  User,
  authState,
  onAuthStateChanged,
  fetchSignInMethodsForEmail,
} from '@angular/fire/auth';
import { updateProfile } from 'firebase/auth';
import { Router } from '@angular/router';
import { Observable, BehaviorSubject } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  user$: Observable<User | null>;
  private currentUserSubject = new BehaviorSubject<User | null>(null);
  private isInitialized = false;

  private isInitializedSubject = new BehaviorSubject<boolean>(false);
  public isAuthInitialized$ = this.isInitializedSubject.asObservable();

  constructor(private auth: Auth, private router: Router) {
    this.user$ = authState(this.auth);
    this.initializeAuth();
  }

  private initializeAuth(): void {
    onAuthStateChanged(this.auth, (user) => {
      console.log('Auth state changed:', user ? user.uid : 'null');
      this.currentUserSubject.next(user);
      this.isInitialized = true;
      this.isInitializedSubject.next(true);
    });
  }

  // Registrar usuario - REDIRIGE A LOGIN
  async registrar(
    email: string,
    password: string,
    name: string
  ): Promise<void> {
    try {
      const credenciales = await createUserWithEmailAndPassword(
        this.auth,
        email,
        password
      );

      if (credenciales.user) {
        await updateProfile(credenciales.user, { displayName: name });
        await sendEmailVerification(credenciales.user);

        // Cerrar sesión inmediatamente después del registro
        await signOut(this.auth);

        throw new Error(
          'Cuenta creada exitosamente. Te hemos enviado un enlace de verificación a tu correo. Verifica tu email antes de iniciar sesión.'
        );
      }
    } catch (error: any) {
      // Si el error es nuestro mensaje de éxito, lo relanzamos
      if (error.message.includes('Cuenta creada exitosamente')) {
        throw error;
      }

      // Manejar otros errores de Firebase
      if (error.code === 'auth/email-already-in-use') {
        throw new Error('Este email ya está registrado');
      } else if (error.code === 'auth/weak-password') {
        throw new Error('La contraseña debe tener al menos 6 caracteres');
      } else if (error.code === 'auth/invalid-email') {
        throw new Error('Email inválido');
      }

      throw new Error('Error al crear la cuenta');
    }
  }

  async login(email: string, password: string): Promise<User> {
    try {
      console.log('Intentando login con:', email);

      // Intento directo de login sin verificaciones previas
      const credenciales = await signInWithEmailAndPassword(
        this.auth,
        email,
        password
      );

      console.log('Login exitoso, verificando email...');

      if (!credenciales.user.emailVerified) {
        await signOut(this.auth);
        throw new Error(
          'Tu correo no ha sido verificado. Revisa tu bandeja de entrada.'
        );
      }

      console.log('Usuario autenticado correctamente');
      return credenciales.user;
    } catch (error: any) {
      console.log('Error de Firebase:', {
        code: error.code,
        message: error.message,
        fullError: error,
      });

      if (
        error.message.includes('correo no ha sido verificado') ||
        error.message.includes('formato del correo')
      ) {
        throw error;
      }

      if (
        error.code === 'auth/invalid-credential' ||
        error.code === 'auth/invalid-login-credentials' ||
        error.code === 'auth/user-not-found' ||
        error.code === 'auth/wrong-password'
      ) {
        console.log('Error de credenciales, verificando si email existe...');

        try {
          await createUserWithEmailAndPassword(this.auth, email, 'test123456');

          throw new Error('Este correo no está registrado');
        } catch (testError: any) {
          console.log('Test de email existente:', testError.code);

          if (testError.code === 'auth/email-already-in-use') {
            throw new Error('Contraseña incorrecta');
          } else {
            throw new Error('Este correo no está registrado');
          }
        }
      }

      switch (error.code) {
        case 'auth/invalid-email':
          throw new Error('El formato del correo no es válido');
        case 'auth/user-disabled':
          throw new Error('Esta cuenta ha sido deshabilitada');
        case 'auth/too-many-requests':
          throw new Error('Demasiados intentos fallidos. Intenta más tarde.');
        case 'auth/network-request-failed':
          throw new Error('Error de conexión. Verifica tu internet.');
        default:
          throw new Error('Error de autenticación. Intenta nuevamente.');
      }
    }
  }

  async logout(): Promise<void> {
    try {
      await signOut(this.auth);
      console.log('Logout exitoso');
    } catch (error) {
      console.error('Error en logout:', error);
    } finally {
      await this.router.navigate(['/login']);
    }
  }

  // Obtener UID - MEJORADO con mejor manejo
  async getUID(): Promise<string | null> {
    return new Promise((resolve) => {
      if (this.isInitialized) {
        const user = this.auth.currentUser;
        resolve(user ? user.uid : null);
      } else {
        // Esperar a que se inicialice
        const unsubscribe = onAuthStateChanged(this.auth, (user) => {
          unsubscribe();
          resolve(user ? user.uid : null);
        });
      }
    });
  }

  // Verificar si el usuario está autenticado
  async isAuthenticated(): Promise<boolean> {
    const uid = await this.getUID();
    return uid !== null;
  }

  // Obtener usuario actual de forma síncrona
  getCurrentUser(): User | null {
    return this.auth.currentUser;
  }

  // Reenviar verificación
  async reenviarVerificacion(): Promise<void> {
    const user = this.auth.currentUser;
    if (user && !user.emailVerified) {
      await sendEmailVerification(user);
      throw new Error('Correo de verificación enviado nuevamente');
    } else {
      throw new Error('No hay usuario para verificar o ya está verificado');
    }
  }

  // Observable para el estado del usuario
  getUsuarioActual(): Observable<User | null> {
    return this.user$;
  }

  // Método para esperar a que se inicialice la autenticación
  waitForAuthInitialization(): Promise<User | null> {
    return new Promise((resolve) => {
      if (this.isInitialized) {
        resolve(this.auth.currentUser);
      } else {
        const unsubscribe = onAuthStateChanged(this.auth, (user) => {
          unsubscribe();
          resolve(user);
        });
      }
    });
  }
}
