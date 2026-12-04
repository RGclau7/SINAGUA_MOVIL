import { useEffect, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { colores, espacio } from '../tema';

// El servidor gratuito se apaga cuando nadie lo usa y tarda en despertar.
// Si la espera pasa de unos segundos, se explica para que nadie piense que la app se trabó.
export const TEXTO_TARDA = 'Conectando con el servidor… La primera vez del día puede tardar hasta un minuto.';

export function useTarda(activo: boolean, ms = 6000): boolean {
  const [tarda, setTarda] = useState(false);
  useEffect(() => {
    if (!activo) {
      setTarda(false);
      return;
    }
    const reloj = setTimeout(() => setTarda(true), ms);
    return () => clearTimeout(reloj);
  }, [activo, ms]);
  return tarda;
}

export function AvisoTarda({ activo }: { activo: boolean }) {
  const tarda = useTarda(activo);
  return tarda ? <Text style={estilos.texto}>{TEXTO_TARDA}</Text> : null;
}

const estilos = StyleSheet.create({
  texto: { marginTop: espacio.md, fontSize: 14, color: colores.textoSuave, textAlign: 'center', lineHeight: 20, paddingHorizontal: espacio.lg },
});
