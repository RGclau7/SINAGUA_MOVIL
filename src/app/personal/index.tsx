import Ionicons from '@expo/vector-icons/Ionicons';
import { Redirect, router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Linking, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FilaReporte } from '../../componentes/FilaReporte';
import { textoTipo } from '../../reportes';
import { obtenerBandeja, urlAviso } from '../../servicios/api';
import { usePersonal } from '../../sesion';
import { colores, espacio, radio } from '../../tema';

type Filtro = 'pendientes' | 'resueltos';

// Bandeja del cobrador o administrador: reportes de las familias para contestar.
export default function PantallaBandeja() {
  const ctx = usePersonal();
  const [filtro, setFiltro] = useState<Filtro>('pendientes');
  const [sinAtender, setSinAtender] = useState(0);
  const [cargado, setCargado] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [recargando, setRecargando] = useState(false);
  const token = ctx?.sesion.token;
  const setReportes = ctx?.setReportes;

  const cargar = useCallback(async () => {
    if (!token || !setReportes) return;
    setError(null);
    try {
      const b = await obtenerBandeja(token, filtro);
      setReportes(b.reportes);
      setSinAtender(b.sinAtender);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudieron cargar los reportes.');
    } finally {
      setCargado(true);
    }
  }, [token, setReportes, filtro]);

  // Mientras la bandeja está a la vista se revisa cada 15 s, para que los reportes nuevos aparezcan solos.
  useFocusEffect(
    useCallback(() => {
      cargar();
      const reloj = setInterval(cargar, 15_000);
      return () => clearInterval(reloj);
    }, [cargar]),
  );

  if (!ctx) return <Redirect href="/" />;
  const { usuario, reportes, salir } = ctx;
  const visibles = reportes.filter((r) => (filtro === 'resueltos' ? r.estado === 'resuelto' : r.estado !== 'resuelto'));

  function confirmarSalida() {
    Alert.alert('¿Salir de SINAGUA?', 'Tendrás que escribir tu PIN otra vez.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Salir',
        style: 'destructive',
        onPress: async () => {
          await salir();
          router.replace('/');
        },
      },
    ]);
  }

  return (
    <SafeAreaView style={estilos.fondo} edges={['top']}>
      <FlatList
        data={visibles}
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
          <View>
            <View style={estilos.encabezado}>
              <View style={{ flex: 1 }}>
                <Text style={estilos.titulo}>Reportes</Text>
                <Text style={estilos.suave}>
                  {usuario.nombre} · {usuario.rol === 'administrador' ? 'Administrador' : 'Cobrador'}
                </Text>
              </View>
              <Pressable
                onPress={() => router.push('/perfil')}
                hitSlop={12}
                accessibilityLabel="Mi perfil"
                style={{ marginRight: espacio.md }}
              >
                <Ionicons name="person-circle-outline" size={25} color={colores.textoSuave} />
              </Pressable>
              <Pressable
                onPress={() => Linking.openURL(urlAviso(ctx.sesion.comunidadId))}
                hitSlop={12}
                accessibilityLabel="Aviso de privacidad"
                style={{ marginRight: espacio.md }}
              >
                <Ionicons name="shield-checkmark-outline" size={23} color={colores.textoSuave} />
              </Pressable>
              <Pressable onPress={confirmarSalida} hitSlop={12} accessibilityLabel="Salir">
                <Ionicons name="log-out-outline" size={24} color={colores.textoSuave} />
              </Pressable>
            </View>

            <View style={estilos.filtros}>
              {(['pendientes', 'resueltos'] as Filtro[]).map((f) => (
                <Pressable key={f} onPress={() => setFiltro(f)} style={[estilos.filtro, filtro === f && estilos.filtroActivo]}>
                  <Text style={[estilos.filtroTexto, filtro === f && estilos.filtroTextoActivo]}>
                    {f === 'pendientes' ? 'Pendientes' : 'Resueltos'}
                  </Text>
                  {f === 'pendientes' && sinAtender > 0 ? (
                    <View style={estilos.contador}>
                      <Text style={estilos.contadorTexto}>{sinAtender}</Text>
                    </View>
                  ) : null}
                </Pressable>
              ))}
            </View>
            {error ? <Text style={estilos.error}>{error}</Text> : null}
          </View>
        }
        ListEmptyComponent={
          cargado ? (
            <View style={estilos.vacio}>
              <Ionicons name="checkmark-done-outline" size={32} color={colores.verde} />
              <Text style={estilos.suave}>{filtro === 'pendientes' ? 'No hay reportes pendientes' : 'Todavía no hay reportes resueltos'}</Text>
            </View>
          ) : undefined
        }
        renderItem={({ item, index }) => (
          <FilaReporte
            reporte={item}
            titulo={item.familia ?? 'Familia'}
            etiqueta={textoTipo(item.tipo)}
            ultimo={index === visibles.length - 1}
            paraPersonal
            onPress={() => router.push(`/reporte/${item.id}`)}
          />
        )}
      />
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  fondo: { flex: 1, backgroundColor: colores.fondo },
  contenido: { padding: espacio.lg, flexGrow: 1 },
  encabezado: { flexDirection: 'row', alignItems: 'center' },
  titulo: { fontSize: 24, fontWeight: '700', color: colores.texto },
  suave: { fontSize: 14, color: colores.textoSuave, marginTop: 2 },
  error: { fontSize: 14, color: colores.rojo, marginTop: espacio.sm },
  filtros: {
    flexDirection: 'row',
    backgroundColor: colores.superficie,
    borderRadius: radio.md,
    padding: 4,
    marginTop: espacio.lg,
    marginBottom: espacio.sm,
  },
  filtro: { flex: 1, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', paddingVertical: 10, borderRadius: radio.sm + 2 },
  filtroActivo: { backgroundColor: colores.fondo },
  filtroTexto: { fontSize: 14, fontWeight: '600', color: colores.textoSuave },
  filtroTextoActivo: { color: colores.texto },
  contador: { minWidth: 20, height: 20, borderRadius: 10, backgroundColor: colores.rojo, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  contadorTexto: { color: colores.blanco, fontSize: 12, fontWeight: '700' },
  vacio: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: espacio.sm, paddingVertical: espacio.xl },
});
