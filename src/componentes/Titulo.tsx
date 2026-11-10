import { StyleSheet, Text } from 'react-native';
import { colores, espacio } from '../tema';

// Título pequeño de sección, en gris.
export function Titulo({ children }: { children: string }) {
  return <Text style={estilos.titulo}>{children}</Text>;
}

const estilos = StyleSheet.create({
  titulo: {
    fontSize: 14,
    fontWeight: '600',
    color: colores.textoSuave,
    marginTop: espacio.xl,
    marginBottom: espacio.sm,
  },
});
