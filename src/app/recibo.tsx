import { Redirect } from 'expo-router';
import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Boton } from '../componentes/Boton';
import { Tarjeta } from '../componentes/Tarjeta';
import { dinero, fechaLarga } from '../formato';
import { reciboAbierto } from '../reciboAbierto';
import { descargarComprobante } from '../servicios/pdf';
import { useFamilia } from '../sesion';
import { colores, espacio } from '../tema';

// El recibo en pantalla, para verlo sin descargar nada; abajo, el botón para guardarlo en PDF.
export default function PantallaRecibo() {
  const ctx = useFamilia();
  const [descargando, setDescargando] = useState(false);
  const recibo = reciboAbierto();
  if (!ctx) return <Redirect href="/" />;
  if (!recibo) return <Redirect href="/recibos" />;
  const { familia } = ctx;

  async function descargar() {
    if (!recibo) return;
    setDescargando(true);
    try {
      await descargarComprobante(familia, recibo);
    } catch {
      Alert.alert('No se pudo crear el comprobante', 'Inténtalo de nuevo.');
    } finally {
      setDescargando(false);
    }
  }

  const fila = (a: string, b: string) => (
    <View style={estilos.fila} key={a}>
      <Text style={estilos.suave}>{a}</Text>
      <Text style={estilos.valor}>{b}</Text>
    </View>
  );

  return (
    <ScrollView contentContainerStyle={estilos.contenido}>
      <Text style={estilos.etiqueta}>Pagado</Text>
      <Text style={estilos.monto}>{dinero(recibo.total)}</Text>
      {recibo.fecha ? <Text style={estilos.suave}>El {fechaLarga(recibo.fecha)}</Text> : null}

      <Tarjeta style={{ marginTop: espacio.xl }}>
        {fila('Folio', recibo.folio)}
        {fila('Titular', familia.titular)}
        {familia.direccion ? fila('Domicilio', familia.direccion) : null}
        {recibo.cobrador ? fila('Cobró', recibo.cobrador) : null}
        {fila('Comunidad', familia.comunidad)}
      </Tarjeta>

      <Text style={[estilos.etiqueta, { marginTop: espacio.xl }]}>Conceptos</Text>
      <View style={{ marginTop: espacio.sm }}>
        {recibo.conceptos.map((c, i) => (
          <View key={`${c.concepto}-${i}`} style={estilos.fila}>
            <Text style={estilos.texto}>{c.concepto}</Text>
            <Text style={estilos.texto}>{dinero(c.monto, false)}</Text>
          </View>
        ))}
        <View style={[estilos.fila, estilos.total]}>
          <Text style={estilos.totalTexto}>Total</Text>
          <Text style={estilos.totalTexto}>{dinero(recibo.total, false)}</Text>
        </View>
      </View>

      <View style={{ marginTop: espacio.xl }}>
        <Boton texto="Descargar PDF" onPress={descargar} cargando={descargando} />
      </View>
    </ScrollView>
  );
}

const estilos = StyleSheet.create({
  contenido: { padding: espacio.lg, paddingBottom: espacio.xl },
  etiqueta: { fontSize: 14, color: colores.textoSuave },
  monto: { fontSize: 40, fontWeight: '700', color: colores.verde, letterSpacing: -1, marginTop: espacio.xs },
  suave: { fontSize: 14, color: colores.textoSuave },
  valor: { fontSize: 14, color: colores.texto, fontWeight: '600', flexShrink: 1, textAlign: 'right' },
  fila: { flexDirection: 'row', justifyContent: 'space-between', gap: espacio.md, paddingVertical: espacio.sm },
  texto: { fontSize: 15, color: colores.texto, flexShrink: 1 },
  total: { borderTopWidth: 1, borderTopColor: colores.linea, marginTop: espacio.xs },
  totalTexto: { fontSize: 16, fontWeight: '700', color: colores.texto },
});
