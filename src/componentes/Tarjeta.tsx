import { StyleSheet, View, type ViewProps } from 'react-native';
import { colores, espacio, radio } from '../tema';

export function Tarjeta({ style, ...resto }: ViewProps) {
  return <View style={[estilos.tarjeta, style]} {...resto} />;
}

const estilos = StyleSheet.create({
  tarjeta: {
    backgroundColor: colores.superficie,
    borderRadius: radio.lg,
    padding: espacio.lg,
  },
});
