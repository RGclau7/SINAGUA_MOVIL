import { Redirect } from 'expo-router';
import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Boton } from '../componentes/Boton';
import { Tarjeta } from '../componentes/Tarjeta';
import { dinero, fechaLarga } from '../formato';
import { descargarFichaDePago } from '../servicios/pdf';
import { useFamilia } from '../sesion';
import { colores, espacio } from '../tema';

export default function PantallaFicha() {
  const ctx = useFamilia();
  const [cargando, setCargando] = useState(false);
  if (!ctx || !ctx.cuenta) return <Redirect href="/" />;

  const { familia, cuenta } = ctx;

  async function descargar() {
    setCargando(true);
    try {
      await descargarFichaDePago(familia, cuenta);
    } catch {
      Alert.alert('No se pudo crear la ficha', 'Inténtalo de nuevo.');
    } finally {
      setCargando(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={estilos.contenido}>
      <Text style={estilos.etiqueta}>Total a pagar</Text>
      <Text style={estilos.monto}>{dinero(cuenta.total)}</Text>
      {cuenta.fechaLimite ? <Text style={estilos.suave}>Antes del {fechaLarga(cuenta.fechaLimite)}</Text> : null}

      <Tarjeta style={{ marginTop: espacio.xl, alignItems: 'center' }}>
        <Text style={estilos.etiqueta}>Referencia</Text>
        <Text style={estilos.referencia}>{cuenta.referencia}</Text>
        <Text style={[estilos.suave, { textAlign: 'center' }]}>Muéstrala al cobrador o en la caja del comité</Text>
      </Tarjeta>

      <View style={{ marginTop: espacio.xl }}>
        {cuenta.conceptos.map((c, i) => (
          <View key={`${c.concepto}-${i}`} style={estilos.fila}>
            <Text style={estilos.texto}>{c.concepto}</Text>
            <Text style={estilos.texto}>{dinero(c.monto, false)}</Text>
          </View>
        ))}
      </View>

      <View style={{ marginTop: espacio.xl }}>
        <Boton texto="Descargar PDF" onPress={descargar} cargando={cargando} />
      </View>
    </ScrollView>
  );
}

const estilos = StyleSheet.create({
  contenido: { padding: espacio.lg, paddingBottom: espacio.xl },
  etiqueta: { fontSize: 14, color: colores.textoSuave },
  monto: { fontSize: 40, fontWeight: '700', color: colores.texto, letterSpacing: -1, marginTop: espacio.xs },
  suave: { fontSize: 14, color: colores.textoSuave, marginTop: espacio.xs },
  referencia: { fontSize: 24, fontWeight: '700', letterSpacing: 2, color: colores.primario, marginVertical: espacio.sm },
  fila: { flexDirection: 'row', justifyContent: 'space-between', gap: espacio.md, paddingVertical: espacio.sm },
  texto: { fontSize: 15, color: colores.texto, flexShrink: 1 },
});
