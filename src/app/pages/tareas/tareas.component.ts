import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  IonicModule,
  ModalController,
  ToastController,
  AlertController,
  ActionSheetController,
} from '@ionic/angular';
import { TareaService, Tarea } from '../../services/tarea.service';
import { AuthService } from '../../services/auth.service';

import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { TareasModalComponent } from 'src/app/components/tareas-modal/tareas-modal.component';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-tareas',
  templateUrl: './tareas.component.html',
  styleUrls: ['./tareas.component.scss'],
  standalone: true,
  imports: [CommonModule, IonicModule, FormsModule],
})
export class TareasComponent implements OnInit, OnDestroy {
  tareas: Tarea[] = [];
  tareasFiltradas: Tarea[] = [];
  filtroActual: 'todas' | 'pendiente' | 'en-progreso' | 'completada' = 'todas';
  estadisticas = {
    total: 0,
    completadas: 0,
    pendientes: 0,
    enProgreso: 0,
    vencidas: 0,
  };

  private subscription: Subscription = new Subscription();

  constructor(
    private tareaService: TareaService,
    private authService: AuthService,
    private modalCtrl: ModalController,
    private toastCtrl: ToastController,
    private alertCtrl: AlertController,
    private actionSheetCtrl: ActionSheetController,
    private router: Router
  ) {}

  ngOnInit() {
    this.cargarTareas();
    this.cargarEstadisticas();
  }

  ngOnDestroy() {
    this.subscription.unsubscribe();
  }

  private cargarTareas(): void {
    const tareasSubscription = this.tareaService.tareas$.subscribe((tareas) => {
      this.tareas = tareas;
      this.aplicarFiltro();
    });
    this.subscription.add(tareasSubscription);
  }

  private cargarEstadisticas(): void {
    const statsSubscription = this.tareaService
      .getEstadisticas()
      .subscribe((stats) => {
        this.estadisticas = stats;
      });
    this.subscription.add(statsSubscription);
  }

  aplicarFiltro(): void {
    switch (this.filtroActual) {
      case 'todas':
        this.tareasFiltradas = [...this.tareas];
        break;
      case 'pendiente':
        this.tareasFiltradas = this.tareas.filter(
          (t) => t.estado === 'pendiente'
        );
        break;
      case 'en-progreso':
        this.tareasFiltradas = this.tareas.filter(
          (t) => t.estado === 'en-progreso'
        );
        break;
      case 'completada':
        this.tareasFiltradas = this.tareas.filter(
          (t) => t.estado === 'completada'
        );
        break;
    }
  }

  cambiarFiltro(
    filtro: 'todas' | 'pendiente' | 'en-progreso' | 'completada'
  ): void {
    this.filtroActual = filtro;
    this.aplicarFiltro();
  }

  async abrirModalCrear(): Promise<void> {
    const modal = await this.modalCtrl.create({
      component: TareasModalComponent,
      componentProps: {
        modo: 'crear',
      },
    });

    await modal.present();
  }

  async abrirModalEditar(tarea: Tarea): Promise<void> {
    const modal = await this.modalCtrl.create({
      component: TareasModalComponent,
      componentProps: {
        modo: 'editar',
        tarea: { ...tarea },
      },
    });

    await modal.present();
  }

  async mostrarOpcionesTarea(tarea: Tarea): Promise<void> {
    const botones = [];

    // Botones según el estado actual
    if (tarea.estado !== 'completada') {
      botones.push({
        text: 'Marcar como Completada',
        icon: 'checkmark-circle',
        handler: () => this.cambiarEstado(tarea.id!, 'completada'),
      });
    }

    if (tarea.estado !== 'en-progreso') {
      botones.push({
        text: 'Marcar como En Progreso',
        icon: 'time',
        handler: () => this.cambiarEstado(tarea.id!, 'en-progreso'),
      });
    }

    if (tarea.estado !== 'pendiente') {
      botones.push({
        text: 'Marcar como Pendiente',
        icon: 'pause-circle',
        handler: () => this.cambiarEstado(tarea.id!, 'pendiente'),
      });
    }

    botones.push(
      {
        text: 'Editar',
        icon: 'create',
        handler: () => this.abrirModalEditar(tarea),
      },
      {
        text: 'Eliminar',
        icon: 'trash',
        role: 'destructive',
        handler: () => this.confirmarEliminar(tarea),
      },
      {
        text: 'Cancelar',
        icon: 'close',
        role: 'cancel',
      }
    );

    const actionSheet = await this.actionSheetCtrl.create({
      header: 'Opciones de Tarea',
      buttons: botones,
    });

    await actionSheet.present();
  }

  async cambiarEstado(
    id: string,
    nuevoEstado: 'pendiente' | 'en-progreso' | 'completada'
  ): Promise<void> {
    try {
      await this.tareaService.actualizarTarea(id, { estado: nuevoEstado });

      const mensajes = {
        pendiente: 'Tarea marcada como pendiente',
        'en-progreso': 'Tarea marcada como en progreso',
        completada: '¡Tarea completada! 🎉',
      };

      await this.presentToast(mensajes[nuevoEstado], 'success');
    } catch (error) {
      await this.presentToast('Error al cambiar el estado de la tarea');
    }
  }

  async confirmarEliminar(tarea: Tarea): Promise<void> {
    const alert = await this.alertCtrl.create({
      header: 'Confirmar Eliminación',
      message: `¿Estás seguro de que deseas eliminar la tarea "${tarea.nombre}"?`,
      buttons: [
        {
          text: 'Cancelar',
          role: 'cancel',
        },
        {
          text: 'Eliminar',
          role: 'destructive',
          handler: () => this.eliminarTarea(tarea.id!),
        },
      ],
    });

    await alert.present();
  }

  async eliminarTarea(id: string): Promise<void> {
    try {
      await this.tareaService.eliminarTarea(id);
      await this.presentToast('Tarea eliminada correctamente', 'success');
    } catch (error) {
      await this.presentToast('Error al eliminar la tarea');
    }
  }

  getColorPrioridad(prioridad: string): string {
    const colores = {
      alta: 'danger',
      media: 'warning',
      baja: 'success',
    };
    return colores[prioridad as keyof typeof colores] || 'medium';
  }

  getColorEstado(estado: string): string {
    const colores = {
      completada: 'success',
      'en-progreso': 'warning',
      pendiente: 'medium',
    };
    return colores[estado as keyof typeof colores] || 'medium';
  }

  getIconoEstado(estado: string): string {
    const iconos = {
      completada: 'checkmark-circle',
      'en-progreso': 'time',
      pendiente: 'pause-circle',
    };
    return iconos[estado as keyof typeof iconos] || 'help-circle';
  }

  estaVencida(tarea: Tarea): boolean {
    if (!tarea.fechaVencimiento || tarea.estado === 'completada') return false;
    return new Date() > tarea.fechaVencimiento;
  }

  formatearFecha(fecha: Date): string {
    return fecha.toLocaleDateString('es-ES', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  }

  async logout(): Promise<void> {
    try {
      this.tareaService.detenerEscucha();
      await this.authService.logout();
      await this.presentToast('Sesión cerrada correctamente', 'success');
    } catch (error) {
      await this.presentToast('Error al cerrar sesión');
    }
  }

  async presentToast(message: string, color: string = 'danger'): Promise<void> {
    const toast = await this.toastCtrl.create({
      message,
      duration: 3000,
      color,
      position: 'bottom',
    });
    await toast.present();
  }

  // Método para refrescar las tareas
  async refrescar(event: any): Promise<void> {
    try {
      // Las tareas se actualizan automáticamente por el observable
      setTimeout(() => {
        event.target.complete();
      }, 1000);
    } catch (error) {
      event.target.complete();
    }
  }
}
