import { StyleSheet, Text } from 'react-native';
import { radio, espacio } from '../tema';

type Props = { texto: string; color: string; fondo: string };

export function Insignia({ texto, color, fondo }: Props) {
  return <Text style={[estilos.base, { color, backgroundColor: fondo }]}>{texto}</Text>;
}

const estilos = StyleSheet.create({
  base: {
    alignSelf: 'flex-start',
    fontSize: 13,
    fontWeight: '700',
    paddingHorizontal: espacio.sm + 2,
    paddingVertical: 4,
    borderRadius: radio.sm,
    overflow: 'hidden',
  },
});
