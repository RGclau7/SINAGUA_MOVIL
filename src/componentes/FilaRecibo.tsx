import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { dinero, fechaCorta, resumenConceptos } from '../formato';
import { descargarComprobante } from '../servicios/pdf';
import { colores, espacio } from '../tema';
import type { Familia, Recibo } from '../tipos';

// Un recibo pagado: qué se pagó, monto y botón para descargar el PDF.
export function FilaRecibo({ familia, recibo, ultimo }: { familia: Familia; recibo: Recibo; ultimo?: boolean }) {
  const [descargando, setDescargando] = useState(false);

  async function descargar() {
    setDescargando(true);
    try {
      await descargarComprobante(familia, recibo);
    } catch {
      Alert.alert('No se pudo crear el comprobante', 'Inténtalo de nuevo.');
    } finally {
      setDescargando(false);
    }
  }

  return (
    <View style={[estilos.fila, !ultimo && estilos.linea]}>
      <View style={{ flex: 1 }}>
        <Text style={estilos.periodo} numberOfLines={1}>
          {resumenConceptos(recibo.conceptos)}
        </Text>
        <Text style={estilos.fecha}>
          {recibo.fecha ? `Pagado el ${fechaCorta(recibo.fecha)}` : 'Pagado'} · {recibo.folio}
        </Text>
      </View>
      <Text style={estilos.monto}>{dinero(recibo.total, false)}</Text>
      <Pressable onPress={descargar} hitSlop={10} style={estilos.boton} accessibilityLabel="Descargar comprobante">
        {descargando ? (
          <ActivityIndicator size="small" color={colores.primario} />
        ) : (
          <Ionicons name="arrow-down-circle-outline" size={24} color={colores.primario} />
        )}
      </Pressable>
    </View>
  );
}

const estilos = StyleSheet.create({
  fila: { flexDirection: 'row', alignItems: 'center', paddingVertical: espacio.md, gap: espacio.md },
  linea: { borderBottomWidth: 1, borderBottomColor: colores.linea },
  periodo: { fontSize: 16, color: colores.texto, fontWeight: '500' },
  fecha: { fontSize: 13, color: colores.textoSuave, marginTop: 2 },
  monto: { fontSize: 16, color: colores.texto, fontWeight: '600' },
  boton: { width: 28, alignItems: 'center' },
});
