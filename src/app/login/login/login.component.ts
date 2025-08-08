import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  IonicModule,
  ToastController,
  LoadingController,
} from '@ionic/angular';
import {
  ReactiveFormsModule,
  FormGroup,
  FormBuilder,
  Validators,
} from '@angular/forms';
import { AuthService } from '../../services/auth.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, IonicModule, ReactiveFormsModule],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss'],
})
export class LoginComponent implements OnInit {
  loginForm: FormGroup = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: [
      '',
      [Validators.required, Validators.minLength(6), Validators.maxLength(12)],
    ],
  });

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router,
    private toastCtrl: ToastController,
    private loadingCtrl: LoadingController
  ) {}

  async ngOnInit() {
    // Verificar si ya está autenticado al cargar la página
    await this.verificarAutenticacion();
  }

  private async verificarAutenticacion(): Promise<void> {
    try {
      const user = await this.authService.waitForAuthInitialization();
      if (user && user.emailVerified) {
        console.log('Usuario ya autenticado, redirigiendo...');
        // Usa navigate con replaceUrl para evitar problemas de navegación
        await this.router.navigate(['/tareas'], {
          replaceUrl: true,
          skipLocationChange: true,
        });
      }
    } catch (error) {
      console.error('Error verificando autenticación:', error);
    }
  }

  get email() {
    return this.loginForm?.get('email');
  }

  get password() {
    return this.loginForm?.get('password');
  }

  async login() {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      await this.presentToast(
        'Por favor, completa correctamente el formulario'
      );
      return;
    }

    const { email, password } = this.loginForm.value;
    const loading = await this.loadingCtrl.create({
      message: 'Iniciando sesión...',
    });
    await loading.present();

    try {
      await this.authService.login(email, password);
      await loading.dismiss();
      await this.router.navigateByUrl('/tareas', { replaceUrl: true });
      await this.presentToast('¡Bienvenido!', 'success');
    } catch (error: any) {
      console.log('Error en login:', error);

      await loading.dismiss();

      let errorMessage = error.message;
      let resetPasswordField = true;
      let resetEmailField = false;

      // Manejo específico de mensajes de error
      if (errorMessage.includes('no está registrado')) {
        resetEmailField = true;
        resetPasswordField = true;
      } else if (errorMessage.includes('formato del correo')) {
        resetEmailField = false; // Para que el usuario pueda corregirlo
        resetPasswordField = true;
      } else if (errorMessage.includes('Contraseña incorrecta')) {
        resetPasswordField = true;
      }

      // Resetear campos según el error
      if (resetPasswordField) {
        this.loginForm.get('password')?.reset();
        this.loginForm.get('password')?.markAsUntouched();
      }
      if (resetEmailField) {
        this.loginForm.get('email')?.reset();
        this.loginForm.get('email')?.markAsUntouched();
      }

      await this.presentToast(errorMessage, 'danger');
    }
  }

  async navegarSignup() {
    await this.router.navigateByUrl('/signup');
  }

  async presentToast(message: string, color: string = 'danger') {
    const toast = await this.toastCtrl.create({
      message,
      duration: 3000,
      color,
      position: 'bottom',
    });
    await toast.present();
  }
}
