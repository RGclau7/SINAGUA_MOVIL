import Ionicons from '@expo/vector-icons/Ionicons';
import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Boton } from '../componentes/Boton';
import { aceptarAviso, urlAviso } from '../servicios/api';
import { useSesion } from '../sesion';
import { colores, espacio, radio } from '../tema';

// Antes de ver sus datos (la primera vez, o si el aviso cambió), la persona acepta el aviso de
// privacidad de su comunidad. Sin aceptar no se puede seguir; puede salir.
const PUNTOS: { icono: keyof typeof Ionicons.glyphMap; texto: string }[] = [
  { icono: 'people-outline', texto: 'El comité del agua de tu comunidad es responsable de tus datos.' },
  { icono: 'lock-closed-outline', texto: 'SINAGUA solo los guarda por encargo del comité: no los publica ni los vende.' },
  { icono: 'eye-off-outline', texto: 'En la página pública solo hay totales, nunca tu nombre ni tu adeudo.' },
  { icono: 'chatbubble-ellipses-outline', texto: 'Para corregir o borrar tus datos, habla con tu comité.' },
];

export default function PantallaAviso() {
  const { sesion, salir, avisoAceptado } = useSesion();
  const [acepto, setAcepto] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!sesion) return <Redirect href="/" />;
  if (!sesion.avisoPendiente) return <Redirect href={sesion.tipo === 'personal' ? '/personal' : '/inicio'} />;
  const actual = sesion;

  async function aceptar() {
    setCargando(true);
    setError(null);
    try {
      await aceptarAviso(actual.token);
      avisoAceptado();
      router.replace(actual.tipo === 'personal' ? '/personal' : '/inicio');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo guardar. Inténtalo de nuevo.');
    } finally {
      setCargando(false);
    }
  }

  return (
    <SafeAreaView style={estilos.fondo}>
      <ScrollView contentContainerStyle={estilos.contenido}>
        <View style={estilos.logo}>
          <Ionicons name="shield-checkmark-outline" size={28} color={colores.primario} />
        </View>
        <Text style={estilos.titulo}>Antes de continuar</Text>
        <Text style={estilos.subtitulo}>Lee cómo se cuidan tus datos. Solo te lo pedimos una vez.</Text>

        <View style={estilos.puntos}>
          {PUNTOS.map((p) => (
            <View key={p.icono} style={estilos.punto}>
              <Ionicons name={p.icono} size={22} color={colores.primario} />
              <Text style={estilos.puntoTexto}>{p.texto}</Text>
            </View>
          ))}
        </View>

        <Pressable onPress={() => Linking.openURL(urlAviso(actual.comunidadId))} hitSlop={8} style={estilos.enlace} accessibilityRole="link">
          <Ionicons name="document-text-outline" size={18} color={colores.primario} />
          <Text style={estilos.enlaceTexto}>Leer el aviso de privacidad completo</Text>
        </Pressable>

        <Pressable
          onPress={() => setAcepto((v) => !v)}
          style={estilos.casilla}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: acepto }}
        >
          <Ionicons name={acepto ? 'checkbox' : 'square-outline'} size={26} color={acepto ? colores.primario : colores.textoSuave} />
          <Text style={estilos.casillaTexto}>He leído y acepto el aviso de privacidad.</Text>
        </Pressable>

        {error ? <Text style={estilos.error}>{error}</Text> : null}

        <View style={estilos.botones}>
          <Boton texto="Aceptar y continuar" onPress={aceptar} cargando={cargando} desactivado={!acepto} />
          <Boton texto="Ahora no, salir" variante="texto" onPress={() => salir().then(() => router.replace('/'))} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  fondo: { flex: 1, backgroundColor: colores.fondo },
  contenido: { padding: espacio.lg, gap: espacio.md, maxWidth: 480, width: '100%', alignSelf: 'center' },
  logo: {
    width: 56,
    height: 56,
    borderRadius: radio.md,
    backgroundColor: colores.primarioSuave,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: espacio.lg,
  },
  titulo: { fontSize: 24, fontWeight: '700', color: colores.texto },
  subtitulo: { fontSize: 15, color: colores.textoSuave, lineHeight: 21 },
  puntos: { gap: espacio.md, paddingVertical: espacio.sm },
  punto: { flexDirection: 'row', gap: espacio.md, alignItems: 'flex-start' },
  puntoTexto: { flex: 1, fontSize: 15, color: colores.texto, lineHeight: 21 },
  enlace: { flexDirection: 'row', gap: espacio.sm, alignItems: 'center' },
  enlaceTexto: { color: colores.primario, fontSize: 15, fontWeight: '600' },
  casilla: {
    flexDirection: 'row',
    gap: espacio.md,
    alignItems: 'center',
    backgroundColor: colores.superficie,
    borderRadius: radio.md,
    padding: espacio.md,
    minHeight: 56,
  },
  casillaTexto: { flex: 1, fontSize: 15, color: colores.texto },
  error: { color: colores.rojo, fontSize: 14 },
  botones: { gap: espacio.sm, marginTop: espacio.sm },
});
