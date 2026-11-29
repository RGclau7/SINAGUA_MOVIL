import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Boton } from '../../componentes/Boton';
import { FilaReporte } from '../../componentes/FilaReporte';
import { obtenerMisReportes } from '../../servicios/api';
import { useFamilia } from '../../sesion';
import { colores, espacio, radio } from '../../tema';

export default function PantallaReportes() {
  const ctx = useFamilia();
  const [error, setError] = useState<string | null>(null);
  const [recargando, setRecargando] = useState(false);
  const token = ctx?.sesion.token;
  const setReportes = ctx?.setReportes;

  const cargar = useCallback(async () => {
    if (!token || !setReportes) return;
    setError(null);
    try {
      setReportes(await obtenerMisReportes(token));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudieron cargar tus reportes.');
    }
  }, [token, setReportes]);

  // Mientras la lista está a la vista se revisa cada 15 s: así aparecen las respuestas nuevas del
  // comité sin tener que entrar al chat ni recargar.
  useFocusEffect(
    useCallback(() => {
      cargar();
      const reloj = setInterval(cargar, 15_000);
      return () => clearInterval(reloj);
    }, [cargar]),
  );

  if (!ctx) return null;
  const { reportes } = ctx;

  return (
    <SafeAreaView style={estilos.fondo} edges={['top']}>
      <FlatList
        data={reportes}
        keyExtractor={(r) => r.id}
        contentContainerStyle={estilos.contenido}
        refreshControl={
          <RefreshControl
            refreshing={recargando}
            onRefresh={async () => {
              setRecargando(true);
              await cargar();
              setRecargando(false);
            }}
          />
        }
        ListHeaderComponent={
          <View style={{ marginBottom: espacio.sm }}>
            <Text style={estilos.titulo}>Reportes</Text>
            <Text style={estilos.suave}>Avisa al comité de una falla y platica con ellos aquí</Text>
            {error ? <Text style={estilos.error}>{error}</Text> : null}
          </View>
        }
        ListEmptyComponent={
          <View style={estilos.vacio}>
            <View style={estilos.icono}>
              <Ionicons name="chatbubble-ellipses-outline" size={28} color={colores.primario} />
            </View>
            <Text style={estilos.suave}>Aún no has enviado reportes</Text>
          </View>
        }
        renderItem={({ item, index }) => (
          <FilaReporte reporte={item} ultimo={index === reportes.length - 1} onPress={() => router.push(`/reporte/${item.id}`)} />
        )}
      />
      <View style={estilos.pie}>
        <Boton texto="Nuevo reporte" onPress={() => router.push('/nuevo-reporte')} />
      </View>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  fondo: { flex: 1, backgroundColor: colores.fondo },
  contenido: { padding: espacio.lg, flexGrow: 1 },
  titulo: { fontSize: 24, fontWeight: '700', color: colores.texto },
  suave: { fontSize: 14, color: colores.textoSuave, marginTop: 2 },
  error: { fontSize: 14, color: colores.rojo, marginTop: espacio.sm },
  vacio: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: espacio.md, paddingVertical: espacio.xl },
  icono: {
    width: 64,
    height: 64,
    borderRadius: radio.lg,
    backgroundColor: colores.primarioSuave,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pie: { paddingHorizontal: espacio.lg, paddingBottom: espacio.md },
});
