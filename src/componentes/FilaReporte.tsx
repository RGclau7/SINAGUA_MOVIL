import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { fechaLista } from '../formato';
import { ESTADOS_REPORTE, iconoTipo, textoEstado, textoTipo } from '../reportes';
import { colores, espacio, radio } from '../tema';
import type { Reporte } from '../tipos';
import { Insignia } from './Insignia';

// Un reporte en la lista, como una conversación: tipo, último mensaje y estado.
export function FilaReporte({
  reporte,
  titulo,
  etiqueta,
  onPress,
  ultimo,
  paraPersonal = false,
}: {
  reporte: Reporte;
  titulo?: string;
  // Texto corto junto al estado (en la bandeja del personal: el tipo de reporte).
  etiqueta?: string;
  onPress: () => void;
  ultimo?: boolean;
  paraPersonal?: boolean;
}) {
  const e = ESTADOS_REPORTE[reporte.estado];
  const vista = reporte.ultimoMensaje?.texto ?? reporte.descripcion;
  const cuando = reporte.ultimoMensaje?.fecha ?? reporte.fecha;

  return (
    <Pressable onPress={onPress} style={({ pressed }) => [estilos.fila, !ultimo && estilos.linea, pressed && { opacity: 0.6 }]}>
      <View style={estilos.icono}>
        <Ionicons name={iconoTipo(reporte.tipo)} size={20} color={colores.primario} />
      </View>
      <View style={{ flex: 1 }}>
        <View style={estilos.arriba}>
          <Text style={[estilos.titulo, reporte.noLeidos > 0 && { fontWeight: '800' }]} numberOfLines={1}>
            {titulo ?? textoTipo(reporte.tipo)}
          </Text>
          <Text style={estilos.hora}>{fechaLista(cuando)}</Text>
        </View>
        <View style={estilos.medio}>
          <Text style={[estilos.vista, reporte.noLeidos > 0 && { color: colores.texto, fontWeight: '600' }]} numberOfLines={1}>
            {vista}
          </Text>
          {reporte.noLeidos > 0 ? (
            <View style={estilos.contador} accessibilityLabel={`${reporte.noLeidos} sin leer`}>
              <Text style={estilos.contadorTexto}>{reporte.noLeidos > 99 ? '99+' : reporte.noLeidos}</Text>
            </View>
          ) : null}
        </View>
        <View style={estilos.abajo}>
          {etiqueta ? (
            <Text style={estilos.etiqueta} numberOfLines={1}>
              {etiqueta}
            </Text>
          ) : null}
          <Insignia texto={textoEstado(reporte, paraPersonal)} color={e.color} fondo={e.fondo} />
        </View>
      </View>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  fila: { flexDirection: 'row', gap: espacio.md, paddingVertical: espacio.md },
  linea: { borderBottomWidth: 1, borderBottomColor: colores.linea },
  icono: {
    width: 44,
    height: 44,
    borderRadius: radio.md,
    backgroundColor: colores.primarioSuave,
    alignItems: 'center',
    justifyContent: 'center',
  },
  arriba: { flexDirection: 'row', alignItems: 'center', gap: espacio.sm },
  titulo: { flex: 1, fontSize: 16, fontWeight: '600', color: colores.texto },
  hora: { fontSize: 12, color: colores.textoSuave },
  medio: { flexDirection: 'row', alignItems: 'center', gap: espacio.sm, marginTop: 2 },
  abajo: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: espacio.sm, marginTop: 6 },
  etiqueta: { fontSize: 13, fontWeight: '600', color: colores.primario },
  vista: { flex: 1, fontSize: 14, color: colores.textoSuave },
  contador: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    paddingHorizontal: 6,
    backgroundColor: colores.primario,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contadorTexto: { color: colores.blanco, fontSize: 12, fontWeight: '700' },
});
