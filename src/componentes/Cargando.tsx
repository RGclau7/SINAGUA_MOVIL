import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { colores, espacio } from '../tema';
import { AvisoTarda } from './AvisoTarda';
import { Boton } from './Boton';

// Pantalla de espera o de error con "Reintentar".
export function Cargando({ error, reintentar }: { error?: string | null; reintentar?: () => void }) {
  return (
    <View style={estilos.centro}>
      {error ? (
        <>
          <Text style={estilos.error}>{error}</Text>
          {reintentar ? (
            <View style={{ marginTop: espacio.md, alignSelf: 'stretch' }}>
              <Boton texto="Reintentar" onPress={reintentar} />
            </View>
          ) : null}
        </>
      ) : (
        <>
          <ActivityIndicator color={colores.primario} />
          <AvisoTarda activo />
        </>
      )}
    </View>
  );
}

const estilos = StyleSheet.create({
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: espacio.lg, backgroundColor: colores.fondo },
  error: { fontSize: 15, color: colores.textoSuave, textAlign: 'center' },
});
