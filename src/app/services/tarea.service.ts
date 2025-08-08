import { Injectable } from '@angular/core';
import {
  Firestore,
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  query,
  where,
  orderBy,
  onSnapshot,
  Timestamp,
  QuerySnapshot,
  DocumentData,
} from '@angular/fire/firestore';
import { AuthService } from './auth.service';
import { Observable, BehaviorSubject } from 'rxjs';

export interface Tarea {
  id?: string;
  nombre: string;
  descripcion: string;
  fechaCreacion: Date;
  fechaVencimiento?: Date;
  estado: 'pendiente' | 'en-progreso' | 'completada';
  prioridad: 'baja' | 'media' | 'alta';
  categoria?: string;
  userId: string;
}

export interface TareaFirebase
  extends Omit<Tarea, 'fechaCreacion' | 'fechaVencimiento'> {
  fechaCreacion: Timestamp;
  fechaVencimiento?: Timestamp;
}

@Injectable({
  providedIn: 'root',
})
export class TareaService {
  private tareasSubject = new BehaviorSubject<Tarea[]>([]);
  public tareas$ = this.tareasSubject.asObservable();

  private unsubscribe: (() => void) | null = null;

  constructor(private firestore: Firestore, private authService: AuthService) {
    this.inicializarEscucha();
  }

  private async inicializarEscucha(): Promise<void> {
    try {
      const user = await this.authService.waitForAuthInitialization();
      if (user) {
        this.escucharTareas(user.uid);
      }
    } catch (error) {
      console.error('Error inicializando escucha:', error);
    }
  }

  private escucharTareas(userId: string): void {
    // Detener escucha anterior si existe
    if (this.unsubscribe) {
      this.unsubscribe();
    }

    const tareasCollection = collection(this.firestore, 'tareas');
    // SOLUCIONADO: Solo usar where, sin orderBy para evitar necesidad de índice compuesto
    const q = query(tareasCollection, where('userId', '==', userId));

    this.unsubscribe = onSnapshot(
      q,
      (snapshot: QuerySnapshot<DocumentData>) => {
        const tareas: Tarea[] = [];
        snapshot.forEach((doc) => {
          const data = doc.data() as TareaFirebase;
          const tarea: Tarea = {
            id: doc.id,
            nombre: data.nombre,
            descripcion: data.descripcion,
            fechaCreacion: data.fechaCreacion.toDate(),
            fechaVencimiento: data.fechaVencimiento?.toDate(),
            estado: data.estado,
            prioridad: data.prioridad,
            categoria: data.categoria,
            userId: data.userId,
          };
          tareas.push(tarea);
        });

        // ORDENAR LOCALMENTE por fechaCreacion descendente (más recientes primero)
        tareas.sort(
          (a, b) => b.fechaCreacion.getTime() - a.fechaCreacion.getTime()
        );

        this.tareasSubject.next(tareas);
      },
      (error) => {
        console.error('Error escuchando tareas:', error);
        // En caso de error, emitir array vacío para evitar bloqueos
        this.tareasSubject.next([]);
      }
    );
  }

  async crearTarea(
    tarea: Omit<Tarea, 'id' | 'userId' | 'fechaCreacion'>
  ): Promise<void> {
    try {
      const userId = await this.authService.getUID();
      if (!userId) {
        throw new Error('Usuario no autenticado');
      }

      const tareaData: Omit<TareaFirebase, 'id'> = {
        nombre: tarea.nombre.trim(),
        descripcion: tarea.descripcion.trim(),
        fechaCreacion: Timestamp.fromDate(new Date()),
        fechaVencimiento: tarea.fechaVencimiento
          ? Timestamp.fromDate(tarea.fechaVencimiento)
          : undefined,
        estado: tarea.estado,
        prioridad: tarea.prioridad,
        categoria: tarea.categoria?.trim(),
        userId: userId,
      };

      const tareasCollection = collection(this.firestore, 'tareas');
      await addDoc(tareasCollection, tareaData);
      console.log('Tarea creada exitosamente');
    } catch (error) {
      console.error('Error creando tarea:', error);
      throw new Error('Error al crear la tarea');
    }
  }

  async actualizarTarea(
    id: string,
    cambios: Partial<Omit<Tarea, 'id' | 'userId' | 'fechaCreacion'>>
  ): Promise<void> {
    try {
      const tareaRef = doc(this.firestore, 'tareas', id);

      const cambiosFirebase: Partial<
        Omit<TareaFirebase, 'id' | 'userId' | 'fechaCreacion'>
      > = {};

      if (cambios.nombre !== undefined) {
        cambiosFirebase.nombre = cambios.nombre.trim();
      }
      if (cambios.descripcion !== undefined) {
        cambiosFirebase.descripcion = cambios.descripcion.trim();
      }
      if (cambios.estado !== undefined) {
        cambiosFirebase.estado = cambios.estado;
      }
      if (cambios.prioridad !== undefined) {
        cambiosFirebase.prioridad = cambios.prioridad;
      }
      if (cambios.categoria !== undefined) {
        cambiosFirebase.categoria = cambios.categoria?.trim();
      }
      if (cambios.fechaVencimiento !== undefined) {
        cambiosFirebase.fechaVencimiento = cambios.fechaVencimiento
          ? Timestamp.fromDate(cambios.fechaVencimiento)
          : undefined;
      }

      await updateDoc(tareaRef, cambiosFirebase);
      console.log('Tarea actualizada exitosamente');
    } catch (error) {
      console.error('Error actualizando tarea:', error);
      throw new Error('Error al actualizar la tarea');
    }
  }

  async eliminarTarea(id: string): Promise<void> {
    try {
      const tareaRef = doc(this.firestore, 'tareas', id);
      await deleteDoc(tareaRef);
      console.log('Tarea eliminada exitosamente');
    } catch (error) {
      console.error('Error eliminando tarea:', error);
      throw new Error('Error al eliminar la tarea');
    }
  }

  async marcarComoCompletada(id: string): Promise<void> {
    await this.actualizarTarea(id, { estado: 'completada' });
  }

  async marcarComoPendiente(id: string): Promise<void> {
    await this.actualizarTarea(id, { estado: 'pendiente' });
  }

  async marcarComoEnProgreso(id: string): Promise<void> {
    await this.actualizarTarea(id, { estado: 'en-progreso' });
  }

  // Métodos para filtrar tareas - MEJORADOS con manejo de errores
  getTareasPorEstado(
    estado: 'pendiente' | 'en-progreso' | 'completada'
  ): Observable<Tarea[]> {
    return new Observable((observer) => {
      const subscription = this.tareas$.subscribe({
        next: (tareas) => {
          try {
            const tareasFiltradas = tareas.filter(
              (tarea) => tarea.estado === estado
            );
            observer.next(tareasFiltradas);
          } catch (error) {
            console.error('Error filtrando tareas por estado:', error);
            observer.next([]);
          }
        },
        error: (error) => {
          console.error('Error en observable de tareas por estado:', error);
          observer.next([]);
        },
      });

      // Cleanup function
      return () => subscription.unsubscribe();
    });
  }

  getTareasPorPrioridad(
    prioridad: 'baja' | 'media' | 'alta'
  ): Observable<Tarea[]> {
    return new Observable((observer) => {
      const subscription = this.tareas$.subscribe({
        next: (tareas) => {
          try {
            const tareasFiltradas = tareas.filter(
              (tarea) => tarea.prioridad === prioridad
            );
            observer.next(tareasFiltradas);
          } catch (error) {
            console.error('Error filtrando tareas por prioridad:', error);
            observer.next([]);
          }
        },
        error: (error) => {
          console.error('Error en observable de tareas por prioridad:', error);
          observer.next([]);
        },
      });

      return () => subscription.unsubscribe();
    });
  }

  getTareasVencidas(): Observable<Tarea[]> {
    return new Observable((observer) => {
      const subscription = this.tareas$.subscribe({
        next: (tareas) => {
          try {
            const ahora = new Date();
            const tareasVencidas = tareas.filter(
              (tarea) =>
                tarea.fechaVencimiento &&
                tarea.fechaVencimiento < ahora &&
                tarea.estado !== 'completada'
            );
            observer.next(tareasVencidas);
          } catch (error) {
            console.error('Error filtrando tareas vencidas:', error);
            observer.next([]);
          }
        },
        error: (error) => {
          console.error('Error en observable de tareas vencidas:', error);
          observer.next([]);
        },
      });

      return () => subscription.unsubscribe();
    });
  }

  // Estadísticas - MEJORADO con manejo de errores
  getEstadisticas(): Observable<{
    total: number;
    completadas: number;
    pendientes: number;
    enProgreso: number;
    vencidas: number;
  }> {
    return new Observable((observer) => {
      const subscription = this.tareas$.subscribe({
        next: (tareas) => {
          try {
            const ahora = new Date();
            const stats = {
              total: tareas.length,
              completadas: tareas.filter((t) => t.estado === 'completada')
                .length,
              pendientes: tareas.filter((t) => t.estado === 'pendiente').length,
              enProgreso: tareas.filter((t) => t.estado === 'en-progreso')
                .length,
              vencidas: tareas.filter(
                (t) =>
                  t.fechaVencimiento &&
                  t.fechaVencimiento < ahora &&
                  t.estado !== 'completada'
              ).length,
            };
            observer.next(stats);
          } catch (error) {
            console.error('Error calculando estadísticas:', error);
            observer.next({
              total: 0,
              completadas: 0,
              pendientes: 0,
              enProgreso: 0,
              vencidas: 0,
            });
          }
        },
        error: (error) => {
          console.error('Error en observable de estadísticas:', error);
          observer.next({
            total: 0,
            completadas: 0,
            pendientes: 0,
            enProgreso: 0,
            vencidas: 0,
          });
        },
      });

      return () => subscription.unsubscribe();
    });
  }

  ngOnDestroy(): void {
    if (this.unsubscribe) {
      this.unsubscribe();
    }
  }

  async reiniciarEscucha(): Promise<void> {
    try {
      const userId = await this.authService.getUID();
      if (userId) {
        this.escucharTareas(userId);
      }
    } catch (error) {
      console.error('Error reiniciando escucha:', error);
    }
  }

  detenerEscucha(): void {
    if (this.unsubscribe) {
      this.unsubscribe();
      this.unsubscribe = null;
    }
    this.tareasSubject.next([]);
    console.log('Escucha de tareas detenida');
  }

  // Obtener una tarea específica por ID
  getTareaPorId(id: string): Observable<Tarea | undefined> {
    return new Observable((observer) => {
      const subscription = this.tareas$.subscribe({
        next: (tareas) => {
          const tarea = tareas.find((t) => t.id === id);
          observer.next(tarea);
        },
        error: (error) => {
          console.error('Error obteniendo tarea por ID:', error);
          observer.next(undefined);
        },
      });

      return () => subscription.unsubscribe();
    });
  }

  // Obtener tareas por categoría
  getTareasPorCategoria(categoria?: string): Observable<Tarea[]> {
    return new Observable((observer) => {
      const subscription = this.tareas$.subscribe({
        next: (tareas) => {
          try {
            const tareasFiltradas = categoria
              ? tareas.filter((tarea) => tarea.categoria === categoria)
              : tareas.filter((tarea) => !tarea.categoria);
            observer.next(tareasFiltradas);
          } catch (error) {
            console.error('Error filtrando tareas por categoría:', error);
            observer.next([]);
          }
        },
        error: (error) => {
          console.error('Error en observable de tareas por categoría:', error);
          observer.next([]);
        },
      });

      return () => subscription.unsubscribe();
    });
  }
}
