import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { fechaHora } from '../formato';
import { ESTADOS_REPORTE, iconoTipo, textoEstado, textoTipo } from '../reportes';
import { colores, espacio, radio } from '../tema';
import type { Reporte } from '../tipos';
import { Insignia } from './Insignia';

// Un reporte en la lista, como una conversación: tipo, último mensaje y estado.
export function FilaReporte({
  reporte,
  titulo,
  onPress,
  ultimo,
  paraPersonal = false,
}: {
  reporte: Reporte;
  titulo?: string;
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
          <Text style={estilos.titulo} numberOfLines={1}>
            {titulo ?? textoTipo(reporte.tipo)}
          </Text>
          <Text style={estilos.hora}>{fechaHora(cuando)}</Text>
        </View>
        <Text style={estilos.vista} numberOfLines={1}>
          {vista}
        </Text>
        <View style={{ marginTop: 6 }}>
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
  vista: { fontSize: 14, color: colores.textoSuave, marginTop: 2 },
});
