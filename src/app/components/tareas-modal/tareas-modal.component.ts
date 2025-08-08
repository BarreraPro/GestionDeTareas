import { Component, OnInit, inject, Input } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  Validators,
  ReactiveFormsModule,
} from '@angular/forms';
import { ModalController } from '@ionic/angular/standalone';
import { TareaService, Tarea } from '../../services/tarea.service';
import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonButtons,
  IonButton,
  IonIcon,
  IonContent,
  IonItem,
  IonLabel,
  IonInput,
  IonTextarea,
  IonNote,
  IonText,
  IonDatetimeButton,
  IonModal,
  IonDatetime,
  IonSelect,
  IonSelectOption,
  IonSpinner,
} from '@ionic/angular/standalone';

@Component({
  selector: 'app-tareas-modal',
  templateUrl: './tareas-modal.component.html',
  styleUrls: ['./tareas-modal.component.scss'],
  standalone: true,
  imports: [
    ReactiveFormsModule,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonButton,
    IonIcon,
    IonContent,
    IonItem,
    IonLabel,
    IonInput,
    IonTextarea,
    IonNote,
    IonText,
    IonDatetimeButton,
    IonModal,
    IonDatetime,
    IonSelect,
    IonSelectOption,
    IonSpinner,
  ],
})
export class TareasModalComponent implements OnInit {
  private modalCtrl = inject(ModalController);
  private tareaService = inject(TareaService);
  private fb = inject(FormBuilder);

  @Input() modo: 'crear' | 'editar' = 'crear';
  @Input() tarea?: Tarea;

  tareaForm!: FormGroup;
  isSubmitting = false;
  minDate = new Date().toISOString();

  estados = [
    { value: 'pendiente', label: 'Pendiente' },
    { value: 'en-progreso', label: 'En progreso' },
    { value: 'completada', label: 'Completada' },
  ];

  prioridades = [
    { value: 'baja', label: 'Baja' },
    { value: 'media', label: 'Media' },
    { value: 'alta', label: 'Alta' },
  ];

  get tituloModal(): string {
    return this.modo === 'crear' ? 'Nueva Tarea' : 'Editar Tarea';
  }

  get textoBoton(): string {
    return this.modo === 'crear' ? 'Crear Tarea' : 'Guardar Cambios';
  }

  ngOnInit() {
    this.initializeForm();
    if (this.modo === 'editar' && this.tarea) {
      this.cargarDatosTarea();
    }
  }

  initializeForm() {
    this.tareaForm = this.fb.group({
      nombre: [
        '',
        [
          Validators.required,
          Validators.minLength(3),
          Validators.maxLength(50),
        ],
      ],
      descripcion: ['', [Validators.maxLength(200)]],
      fechaVencimiento: [null],
      estado: ['pendiente', Validators.required],
      prioridad: ['media', Validators.required],
      categoria: [''],
    });
  }

  cargarDatosTarea() {
    if (!this.tarea) return;

    this.tareaForm.patchValue({
      nombre: this.tarea.nombre,
      descripcion: this.tarea.descripcion || '',
      fechaVencimiento: this.tarea.fechaVencimiento
        ? this.tarea.fechaVencimiento.toISOString()
        : null,
      estado: this.tarea.estado,
      prioridad: this.tarea.prioridad,
      categoria: this.tarea.categoria || '',
    });
  }

  async onSubmit() {
    if (this.tareaForm.invalid || this.isSubmitting) return;

    this.isSubmitting = true;

    try {
      const formValue = this.tareaForm.value;
      const tareaData = {
        nombre: formValue.nombre,
        descripcion: formValue.descripcion,
        fechaVencimiento: formValue.fechaVencimiento
          ? new Date(formValue.fechaVencimiento)
          : undefined,
        estado: formValue.estado,
        prioridad: formValue.prioridad,
        categoria: formValue.categoria,
      };

      if (this.modo === 'crear') {
        await this.tareaService.crearTarea(tareaData);
      } else if (this.modo === 'editar' && this.tarea?.id) {
        await this.tareaService.actualizarTarea(this.tarea.id, tareaData);
      }

      this.dismiss(true);
    } catch (error) {
      console.error(
        `Error al ${this.modo === 'crear' ? 'crear' : 'actualizar'} tarea:`,
        error
      );
    } finally {
      this.isSubmitting = false;
    }
  }

  dismiss(success = false) {
    this.modalCtrl.dismiss(success);
  }

  get nombre() {
    return this.tareaForm.get('nombre');
  }

  get descripcion() {
    return this.tareaForm.get('descripcion');
  }
}
