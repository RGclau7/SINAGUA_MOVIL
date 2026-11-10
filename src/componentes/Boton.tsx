import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
import { colores, espacio, radio } from '../tema';

type Props = {
  texto: string;
  onPress: () => void;
  cargando?: boolean;
  desactivado?: boolean;
  variante?: 'primario' | 'texto';
};

export function Boton({ texto, onPress, cargando = false, desactivado = false, variante = 'primario' }: Props) {
  const esTexto = variante === 'texto';
  const apagado = cargando || desactivado;
  return (
    <Pressable
      onPress={onPress}
      disabled={apagado}
      style={({ pressed }) => [
        estilos.base,
        esTexto ? null : estilos.primario,
        desactivado && !esTexto && estilos.apagado,
        pressed && { opacity: 0.7 },
      ]}
    >
      {cargando ? (
        <ActivityIndicator color={esTexto ? colores.primario : colores.blanco} />
      ) : (
        <Text style={[estilos.texto, esTexto && { color: colores.primario }]}>{texto}</Text>
      )}
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  base: {
    minHeight: 52,
    borderRadius: radio.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: espacio.md,
  },
  primario: { backgroundColor: colores.primario },
  apagado: { backgroundColor: '#B7CFDF' },
  texto: { color: colores.blanco, fontSize: 16, fontWeight: '600' },
});
