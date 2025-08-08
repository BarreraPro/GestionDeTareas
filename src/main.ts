import { bootstrapApplication } from '@angular/platform-browser';
import {
  provideRouter,
  withPreloading,
  PreloadAllModules,
} from '@angular/router';
import { provideIonicAngular } from '@ionic/angular/standalone';

import { provideFirebaseApp, initializeApp } from '@angular/fire/app';
import { provideAuth, getAuth } from '@angular/fire/auth';
import { provideFirestore, getFirestore } from '@angular/fire/firestore';

import { environment } from './environments/environment';
import { AppComponent } from './app/app.component';
import { routes } from './app/app.routes';

import { addIcons } from 'ionicons';
import {
  logOutOutline,
  clipboardOutline,
  calendar,
  alarm,
  warning,
  pricetag,
  checkmark,
  play,
  create,
  trash,
  ellipsisVertical,
  time,
  pauseCircle,
  checkmarkCircle,
  close,
} from 'ionicons/icons';

addIcons({
  'log-out-outline': logOutOutline,
  'clipboard-outline': clipboardOutline,
  calendar: calendar,
  alarm: alarm,
  warning: warning,
  pricetag: pricetag,
  checkmark: checkmark,
  play: play,
  create: create,
  trash: trash,
  'ellipsis-vertical': ellipsisVertical,
  time: time,
  'pause-circle': pauseCircle,
  'checkmark-circle': checkmarkCircle,
  close: close,
});

bootstrapApplication(AppComponent, {
  providers: [
    provideIonicAngular(),
    provideRouter(routes, withPreloading(PreloadAllModules)),
    provideFirebaseApp(() => initializeApp(environment.firebaseConfig)),
    provideAuth(() => {
      const auth = getAuth();
      // Configurar Firebase Auth en español
      auth.languageCode = 'es';
      return auth;
    }),
    provideFirestore(() => getFirestore()),
  ],
});
