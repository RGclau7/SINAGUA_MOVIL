import { useCallback, useEffect, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Cargando } from '../../componentes/Cargando';
import { Tarjeta } from '../../componentes/Tarjeta';
import { Titulo } from '../../componentes/Titulo';
import { dinero, fechaCorta } from '../../formato';
import { obtenerFinanzas } from '../../servicios/api';
import { useSesion } from '../../sesion';
import { colores, espacio } from '../../tema';
import type { Finanzas } from '../../tipos';

export default function PantallaFinanzas() {
  const { sesion } = useSesion();
  const [datos, setDatos] = useState<Finanzas | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [recargando, setRecargando] = useState(false);

  const cargar = useCallback(async () => {
    if (!sesion) return;
    setError(null);
    try {
      setDatos(await obtenerFinanzas(sesion.token));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo cargar la información.');
    }
  }, [sesion]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  if (!datos) {
    return (
      <SafeAreaView style={estilos.fondo}>
        <Cargando error={error} reintentar={cargar} />
      </SafeAreaView>
    );
  }

  const total = Math.max(datos.totalIngresado + datos.totalGastado, 1);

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
        <Text style={estilos.titulo}>Finanzas</Text>
        <Text style={estilos.suave}>Dinero de la comunidad</Text>

        <Text style={[estilos.suave, { marginTop: espacio.xl }]}>Saldo disponible</Text>
        <Text style={estilos.saldo}>{dinero(datos.saldoDisponible, false)}</Text>

        <Tarjeta style={{ marginTop: espacio.lg }}>
          <Text style={estilos.mes}>{datos.mes}</Text>
          <View style={estilos.barra}>
            <View style={{ flex: datos.totalIngresado / total, backgroundColor: colores.verde }} />
            <View style={{ flex: datos.totalGastado / total, backgroundColor: colores.rojo }} />
          </View>
          <View style={estilos.leyenda}>
            <View>
              <Text style={estilos.suave}>Entró</Text>
              <Text style={[estilos.cifra, { color: colores.verde }]}>{dinero(datos.totalIngresado, false)}</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={estilos.suave}>Se gastó</Text>
              <Text style={[estilos.cifra, { color: colores.rojo }]}>{dinero(datos.totalGastado, false)}</Text>
            </View>
          </View>
        </Tarjeta>

        <Titulo>En qué se gastó</Titulo>
        {datos.gastos.length === 0 ? <Text style={estilos.suave}>Todavía no hay gastos registrados.</Text> : null}
        {datos.gastos.map((g, i) => (
          <View key={g.id} style={[estilos.gasto, i < datos.gastos.length - 1 && estilos.linea]}>
            <View style={{ flex: 1 }}>
              <Text style={estilos.concepto}>{g.concepto}</Text>
              <Text style={estilos.fecha}>{fechaCorta(g.fecha)}</Text>
            </View>
            <Text style={estilos.montoGasto}>{dinero(g.monto, false)}</Text>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  fondo: { flex: 1, backgroundColor: colores.fondo },
  contenido: { padding: espacio.lg, paddingBottom: espacio.xl },
  titulo: { fontSize: 24, fontWeight: '700', color: colores.texto },
  suave: { fontSize: 14, color: colores.textoSuave },
  saldo: { fontSize: 40, fontWeight: '700', color: colores.texto, letterSpacing: -1, marginTop: espacio.xs },
  mes: { fontSize: 15, fontWeight: '600', color: colores.texto },
  barra: {
    flexDirection: 'row',
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
    gap: 3,
    marginTop: espacio.md,
  },
  leyenda: { flexDirection: 'row', justifyContent: 'space-between', marginTop: espacio.md },
  cifra: { fontSize: 18, fontWeight: '600', marginTop: 2 },
  gasto: { flexDirection: 'row', alignItems: 'center', paddingVertical: espacio.md, gap: espacio.md },
  linea: { borderBottomWidth: 1, borderBottomColor: colores.linea },
  concepto: { fontSize: 16, color: colores.texto },
  fecha: { fontSize: 13, color: colores.textoSuave, marginTop: 2 },
  montoGasto: { fontSize: 16, fontWeight: '600', color: colores.texto },
});
