import { Stack, router, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { Notificaciones } from '../componentes/Notificaciones';
import { VigiaMensajes } from '../componentes/VigiaMensajes';
import { ProveedorSesion, useSesion } from '../sesion';
import { colores } from '../tema';

// Mientras falte aceptar el aviso de privacidad, ninguna pantalla con datos se puede abrir.
function GuardiaAviso() {
  const { sesion } = useSesion();
  const segmentos = useSegments();
  const enAviso = segmentos[0] === 'aviso';
  useEffect(() => {
    if (sesion?.avisoPendiente && !enAviso) router.replace('/aviso');
  }, [sesion?.avisoPendiente, enAviso]);
  return null;
}

export default function Layout() {
  return (
    <ProveedorSesion>
      <StatusBar style="dark" />
      <GuardiaAviso />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colores.fondo },
          headerTintColor: colores.texto,
          headerShadowVisible: false,
          headerTitleStyle: { fontWeight: '600' },
          headerBackTitle: 'Atrás',
          contentStyle: { backgroundColor: colores.fondo },
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="ficha" options={{ title: 'Ficha de pago' }} />
        <Stack.Screen name="recibos" options={{ title: 'Recibos' }} />
        <Stack.Screen name="recibo" options={{ title: 'Recibo' }} />
        <Stack.Screen name="perfil" options={{ title: 'Mi perfil' }} />
        <Stack.Screen name="nuevo-reporte" options={{ title: 'Nuevo reporte', presentation: 'modal' }} />
        <Stack.Screen name="pedir-pin" options={{ title: '' }} />
        <Stack.Screen name="activar" options={{ title: 'Activar mi cuenta' }} />
        <Stack.Screen name="aviso" options={{ headerShown: false, gestureEnabled: false }} />
        <Stack.Screen name="personal/index" options={{ headerShown: false }} />
        <Stack.Screen name="reporte/[id]" options={{ title: 'Reporte' }} />
      </Stack>
      <VigiaMensajes />
      {/* Las notificaciones del teléfono no existen en la versión web. */}
      {Platform.OS !== 'web' ? <Notificaciones /> : null}
    </ProveedorSesion>
  );
}
