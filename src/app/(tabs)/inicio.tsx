import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Linking, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Boton } from '../../componentes/Boton';
import { Cargando } from '../../componentes/Cargando';
import { FilaRecibo } from '../../componentes/FilaRecibo';
import { Insignia } from '../../componentes/Insignia';
import { Tarjeta } from '../../componentes/Tarjeta';
import { Titulo } from '../../componentes/Titulo';
import { dinero, fechaCorta } from '../../formato';
import { obtenerCuenta, urlAviso } from '../../servicios/api';
import { useFamilia } from '../../sesion';
import { colores, espacio, estiloEstado } from '../../tema';

export default function PantallaInicio() {
  const ctx = useFamilia();
  const [error, setError] = useState<string | null>(null);
  const [recargando, setRecargando] = useState(false);
  const token = ctx?.sesion.token;
  const setCuenta = ctx?.setCuenta;

  const cargar = useCallback(async () => {
    if (!token || !setCuenta) return;
    setError(null);
    try {
      setCuenta(await obtenerCuenta(token));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo cargar tu cuenta.');
    }
  }, [token, setCuenta]);

  // Se actualiza cada vez que vuelves a esta pantalla.
  useFocusEffect(
    useCallback(() => {
      cargar();
    }, [cargar]),
  );

  if (!ctx) return null;
  const { familia, cuenta, salir } = ctx;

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

  const encabezado = (
    <View style={estilos.encabezado}>
      <View style={{ flex: 1 }}>
        <Text style={estilos.hola}>Hola, {familia.titular.split(' ')[0]}</Text>
        <Text style={estilos.lugar}>{familia.direccion || familia.comunidad}</Text>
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
  );

  if (!cuenta) {
    return (
      <SafeAreaView style={estilos.fondo} edges={['top']}>
        <View style={estilos.contenido}>{encabezado}</View>
        <Cargando error={error} reintentar={cargar} />
      </SafeAreaView>
    );
  }

  const e = estiloEstado[cuenta.estado];
  const ultimos = cuenta.recibos.slice(0, 3);

  return (
    <SafeAreaView style={estilos.fondo} edges={['top']}>
      <ScrollView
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
      >
        {encabezado}

        <Tarjeta style={{ marginTop: espacio.lg }}>
          <Insignia texto={e.texto} color={e.color} fondo={e.fondo} />
          {cuenta.estado === 'al_dia' ? (
            <>
              <Text style={[estilos.monto, { color: colores.verde }]}>{dinero(0, false)}</Text>
              <Text style={estilos.vence}>No tienes pagos pendientes</Text>
            </>
          ) : (
            <>
              <Text style={estilos.monto}>{dinero(cuenta.total, false)}</Text>
              {cuenta.fechaLimite ? (
                <Text style={[estilos.vence, cuenta.estado === 'vencido' && { color: colores.rojo }]}>
                  {cuenta.estado === 'vencido' ? 'Venció' : 'Vence'} el {fechaCorta(cuenta.fechaLimite)}
                </Text>
              ) : null}
              <View style={{ marginTop: espacio.lg }}>
                <Boton texto="Ver ficha de pago" onPress={() => router.push('/ficha')} />
              </View>
            </>
          )}
        </Tarjeta>

        <View style={estilos.filaTitulo}>
          <Titulo>Últimos recibos</Titulo>
          {ultimos.length > 0 ? (
            <Pressable onPress={() => router.push('/recibos')} hitSlop={8}>
              <Text style={estilos.verTodos}>Ver todos</Text>
            </Pressable>
          ) : null}
        </View>
        {ultimos.length === 0 ? <Text style={estilos.vacio}>Todavía no hay pagos.</Text> : null}
        {ultimos.map((r, i) => (
          <FilaRecibo key={r.id} familia={familia} recibo={r} ultimo={i === ultimos.length - 1} />
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  fondo: { flex: 1, backgroundColor: colores.fondo },
  contenido: { padding: espacio.lg, paddingBottom: espacio.xl },
  encabezado: { flexDirection: 'row', alignItems: 'center' },
  hola: { fontSize: 24, fontWeight: '700', color: colores.texto },
  lugar: { fontSize: 14, color: colores.textoSuave, marginTop: 2 },
  monto: { fontSize: 44, fontWeight: '700', color: colores.texto, marginTop: espacio.md, letterSpacing: -1 },
  vence: { fontSize: 15, color: colores.textoSuave, marginTop: 2 },
  filaTitulo: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  verTodos: { fontSize: 14, color: colores.primario, fontWeight: '600', marginBottom: espacio.sm },
  vacio: { fontSize: 15, color: colores.textoSuave },
});
