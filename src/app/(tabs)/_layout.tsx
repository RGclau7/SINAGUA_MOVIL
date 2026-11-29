import Ionicons from '@expo/vector-icons/Ionicons';
import { Redirect } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import type { ColorValue } from 'react-native';
import { useSesion } from '../../sesion';
import { colores } from '../../tema';

type Icono = keyof typeof Ionicons.glyphMap;

const icono = (activo: Icono, inactivo: Icono) =>
  function IconoPestana({ color, focused }: { color: ColorValue; focused: boolean }) {
    return <Ionicons name={focused ? activo : inactivo} color={color as string} size={24} />;
  };

export default function LayoutPestanas() {
  const { sesion, reportes } = useSesion();
  const sinLeer = reportes.reduce((n, r) => n + (r.noLeidos ?? 0), 0);
  if (!sesion) return <Redirect href="/" />;
  if (sesion.tipo === 'personal') return <Redirect href="/personal" />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colores.primario,
        tabBarInactiveTintColor: '#9CA3AF',
        tabBarStyle: { borderTopColor: colores.linea, backgroundColor: colores.fondo },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '500' },
        sceneStyle: { backgroundColor: colores.fondo },
      }}
    >
      <Tabs.Screen name="inicio" options={{ title: 'Inicio', tabBarIcon: icono('home', 'home-outline') }} />
      <Tabs.Screen name="finanzas" options={{ title: 'Finanzas', tabBarIcon: icono('pie-chart', 'pie-chart-outline') }} />
      <Tabs.Screen
        name="reportes"
        options={{
          title: 'Reportes',
          tabBarIcon: icono('chatbubble', 'chatbubble-outline'),
          tabBarBadge: sinLeer > 0 ? (sinLeer > 99 ? '99+' : sinLeer) : undefined,
          tabBarBadgeStyle: { backgroundColor: colores.primario, color: colores.blanco },
        }}
      />
    </Tabs>
  );
}
