import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { dinero, fechaCorta, resumenConceptos } from '../formato';
import { router } from 'expo-router';
import { abrirRecibo } from '../reciboAbierto';
import { descargarComprobante } from '../servicios/pdf';
import { colores, espacio } from '../tema';
import type { Familia, Recibo } from '../tipos';

// Un recibo pagado: qué se pagó y monto. Tocarlo abre el recibo en pantalla; el botón descarga el PDF.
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
      <Pressable
        style={({ pressed }) => [estilos.abrir, pressed && { opacity: 0.6 }]}
        onPress={() => {
          abrirRecibo(recibo);
          router.push('/recibo');
        }}
        accessibilityRole="button"
        accessibilityLabel="Ver recibo"
      >
        <View style={{ flex: 1 }}>
          <Text style={estilos.periodo} numberOfLines={1}>
            {resumenConceptos(recibo.conceptos)}
          </Text>
          <Text style={estilos.fecha}>
            {recibo.fecha ? `Pagado el ${fechaCorta(recibo.fecha)}` : 'Pagado'} · {recibo.folio}
          </Text>
        </View>
        <Text style={estilos.monto}>{dinero(recibo.total, false)}</Text>
      </Pressable>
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
  abrir: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: espacio.md },
  boton: { width: 28, alignItems: 'center' },
});
