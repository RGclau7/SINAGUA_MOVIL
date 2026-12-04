import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect, useRef } from 'react';
import { activarNotificaciones, reporteDeNotificacion } from '../servicios/notificaciones';
import { useSesion } from '../sesion';

/**
 * Activa las notificaciones del teléfono en cuanto hay sesión (y el aviso de privacidad está
 * aceptado), y al tocar una notificación abre el chat de ese reporte, aunque la app estuviera cerrada.
 */
export function Notificaciones() {
  const { sesion } = useSesion();
  const lista = !!sesion && !sesion.avisoPendiente;
  const token = lista ? sesion!.token : null;
  const ultima = Notifications.useLastNotificationResponse();
  const abierta = useRef<string | null>(null);

  useEffect(() => {
    if (token) activarNotificaciones(token);
  }, [token]);

  useEffect(() => {
    if (!lista || !ultima) return;
    const clave = ultima.notification.request.identifier;
    const id = reporteDeNotificacion(ultima);
    if (!id || abierta.current === clave) return;
    abierta.current = clave;
    router.push(`/reporte/${id}`);
  }, [lista, ultima]);

  return null;
}
