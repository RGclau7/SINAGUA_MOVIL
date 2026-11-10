import { Redirect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { FlatList, StyleSheet, Text } from 'react-native';
import { Cargando } from '../componentes/Cargando';
import { FilaRecibo } from '../componentes/FilaRecibo';
import { obtenerRecibos } from '../servicios/api';
import { useFamilia } from '../sesion';
import { colores, espacio } from '../tema';
import type { Recibo } from '../tipos';

export default function PantallaRecibos() {
  const ctx = useFamilia();
  const [recibos, setRecibos] = useState<Recibo[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const token = ctx?.sesion.token;

  const cargar = useCallback(async () => {
    if (!token) return;
    setError(null);
    try {
      setRecibos(await obtenerRecibos(token));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudieron cargar los recibos.');
    }
  }, [token]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  if (!ctx) return <Redirect href="/" />;
  if (!recibos) return <Cargando error={error} reintentar={cargar} />;

  return (
    <FlatList
      data={recibos}
      keyExtractor={(r) => r.id}
      contentContainerStyle={estilos.lista}
      ListEmptyComponent={<Text style={estilos.vacio}>Todavía no hay pagos.</Text>}
      renderItem={({ item, index }) => <FilaRecibo familia={ctx.familia} recibo={item} ultimo={index === recibos.length - 1} />}
    />
  );
}

const estilos = StyleSheet.create({
  lista: { paddingHorizontal: espacio.lg, paddingBottom: espacio.xl },
  vacio: { fontSize: 15, color: colores.textoSuave, marginTop: espacio.lg },
});
