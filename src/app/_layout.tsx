import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ProveedorSesion } from '../sesion';
import { colores } from '../tema';

export default function Layout() {
  return (
    <ProveedorSesion>
      <StatusBar style="dark" />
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
        <Stack.Screen name="nuevo-reporte" options={{ title: 'Nuevo reporte', presentation: 'modal' }} />
        <Stack.Screen name="pedir-pin" options={{ title: '' }} />
        <Stack.Screen name="personal/index" options={{ headerShown: false }} />
        <Stack.Screen name="reporte/[id]" options={{ title: 'Reporte' }} />
      </Stack>
    </ProveedorSesion>
  );
}
