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
  AbstractControl,
} from '@angular/forms';
import { AuthService } from '../../services/auth.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-signup',
  standalone: true,
  imports: [CommonModule, IonicModule, ReactiveFormsModule],
  templateUrl: './signup.component.html',
  styleUrls: ['./signup.component.scss'],
})
export class SignupComponent implements OnInit {
  signupForm!: FormGroup;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router,
    private toastCtrl: ToastController,
    private loadingCtrl: LoadingController
  ) {}

  ngOnInit() {
    this.signupForm = this.fb.group(
      {
        name: ['', [Validators.required, Validators.minLength(2)]],
        email: ['', [Validators.required, Validators.email]],
        password: ['', [Validators.required, Validators.minLength(6)]],
        confirmPassword: ['', [Validators.required]],
      },
      {
        validators: this.passwordMatchValidator,
      }
    );
  }

  // Validator personalizado para confirmar contraseña
  passwordMatchValidator(
    control: AbstractControl
  ): { [key: string]: boolean } | null {
    const password = control.get('password');
    const confirmPassword = control.get('confirmPassword');

    if (!password || !confirmPassword) {
      return null;
    }

    return password.value === confirmPassword.value
      ? null
      : { passwordMismatch: true };
  }

  // Getters para facilitar el acceso a los controles del formulario
  get name() {
    return this.signupForm.get('name');
  }
  get email() {
    return this.signupForm.get('email');
  }
  get password() {
    return this.signupForm.get('password');
  }
  get confirmPassword() {
    return this.signupForm.get('confirmPassword');
  }

  // Métodos de validación visual
  shouldShowErrors(fieldName: string): boolean {
    const field = this.signupForm.get(fieldName);
    return !!(field && field.invalid && field.touched);
  }

  isFieldValid(fieldName: string): boolean {
    const field = this.signupForm.get(fieldName);
    return !!(field && field.valid && field.touched);
  }

  isFieldTouched(fieldName: string): boolean {
    const field = this.signupForm.get(fieldName);
    return !!(field && field.touched);
  }

  getFieldClasses(fieldName: string): string {
    const field = this.signupForm.get(fieldName);
    if (!field) return '';

    let classes = '';

    if (field.touched) {
      classes += 'touched ';
      if (field.valid) {
        classes += 'valid ';
      } else if (field.invalid) {
        classes += 'invalid ';
      }
    }

    return classes.trim();
  }

  onInputFocus(fieldName: string) {
    // Lógica adicional si es necesaria
  }

  onInputBlur(fieldName: string) {
    const field = this.signupForm.get(fieldName);
    if (field && !field.touched) {
      field.markAsTouched();
    }
  }

  async signup() {
    if (this.signupForm.invalid) {
      this.signupForm.markAllAsTouched();
      await this.presentToast(
        'Por favor, completa correctamente el formulario'
      );
      return;
    }

    const { name, email, password } = this.signupForm.value;

    const loading = await this.loadingCtrl.create({
      message: 'Creando cuenta...',
    });
    await loading.present();

    try {
      await this.authService.registrar(email, password, name);
      await loading.dismiss();

      // El AuthService ya maneja el mensaje de éxito
      // Simplemente redirigimos al login
      await this.router.navigateByUrl('/login', { replaceUrl: true });
    } catch (error: any) {
      await loading.dismiss();

      // Si es nuestro mensaje de éxito, mostrarlo como éxito
      if (error.message.includes('Cuenta creada exitosamente')) {
        await this.presentToast(error.message, 'success');
        // Esperar un poco y redirigir
        setTimeout(async () => {
          await this.router.navigateByUrl('/login', { replaceUrl: true });
        }, 1500);
      } else {
        await this.presentToast(error.message || 'Error al crear la cuenta');
      }
    }
  }

  async navegarLogin() {
    await this.router.navigateByUrl('/login');
  }

  async presentToast(message: string, color: string = 'danger') {
    const toast = await this.toastCtrl.create({
      message,
      duration: 4000, // Más tiempo para leer el mensaje
      color,
      position: 'bottom',
    });
    await toast.present();
  }
}
