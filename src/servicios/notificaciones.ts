import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { registrarTelefono } from './api';

// Notificaciones del teléfono (como WhatsApp): llegan aunque la app esté cerrada.
// El servidor las manda por Expo Push cuando hay un mensaje o un reporte nuevo.
//
// Con la app abierta no se muestra la del sistema: ahí ya aparece el aviso propio de arriba
// (VigiaMensajes), que no sale si la persona ya está dentro de ese chat.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: false,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

/** Pide permiso (Android 13+ e iPhone), crea el canal de Android y manda el token al servidor. */
export async function activarNotificaciones(token: string): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('mensajes', {
        name: 'Mensajes y reportes',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 150, 250],
        lightColor: '#0B6FA4',
        sound: 'default',
      });
    }

    let permiso = await Notifications.getPermissionsAsync();
    if (!permiso.granted && permiso.canAskAgain) permiso = await Notifications.requestPermissionsAsync();
    if (!permiso.granted) return;

    // El id del proyecto lo agrega EAS al compilar (extra.eas.projectId). Sin él, por ejemplo en
    // Expo Go, no hay notificaciones y la app sigue funcionando igual.
    const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
    if (!projectId) return;
    const { data } = await Notifications.getExpoPushTokenAsync({ projectId });
    await registrarTelefono(token, data);
  } catch {
    // Sin Firebase configurado, sin internet o en un emulador sin Google Play: sin notificaciones.
  }
}

/** Reporte que hay que abrir por una notificación tocada (o null). */
export function reporteDeNotificacion(r: Notifications.NotificationResponse | null | undefined): string | null {
  const id = r?.notification.request.content.data?.reporte_id;
  return typeof id === 'string' && id.length > 0 ? id : null;
}
