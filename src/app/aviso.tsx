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
// Estilo "centro de privacidad": compromisos en tarjetas con ícono y la aceptación en una tarjeta aparte.
const PUNTOS: { icono: keyof typeof Ionicons.glyphMap; titulo: string; texto: string }[] = [
  { icono: 'people-outline', titulo: 'Tu comité es responsable', texto: 'El comité del agua de tu comunidad responde por tus datos.' },
  { icono: 'lock-closed-outline', titulo: 'Solo por encargo', texto: 'SINAGUA los guarda para el comité: no los publica ni los vende.' },
  { icono: 'eye-off-outline', titulo: 'Nada personal en público', texto: 'En la página pública solo hay totales, nunca tu nombre ni tu adeudo.' },
  { icono: 'chatbubble-ellipses-outline', titulo: 'Tú decides', texto: 'Para corregir o borrar tus datos, habla con tu comité.' },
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
    <SafeAreaView style={estilos.fondo} edges={['top', 'left', 'right', 'bottom']}>
      <ScrollView contentContainerStyle={estilos.contenido}>
        <View style={estilos.cabeza}>
          <View style={estilos.sello}>
            <Ionicons name="shield-checkmark" size={26} color={colores.blanco} />
          </View>
          <View style={estilos.chip}>
            <View style={estilos.chipPunto} />
            <Text style={estilos.chipTexto}>Solo te lo pedimos una vez</Text>
          </View>
        </View>

        <View style={estilos.textos}>
          <Text style={estilos.titulo} accessibilityRole="header">Antes de continuar</Text>
          <Text style={estilos.subtitulo}>Así cuidamos tus datos y los de tu familia.</Text>
        </View>

        <View style={estilos.puntos}>
          {PUNTOS.map((p) => (
            <View key={p.icono} style={estilos.punto}>
              <View style={estilos.icono}>
                <Ionicons name={p.icono} size={20} color={colores.primario} />
              </View>
              <View style={estilos.puntoTextos}>
                <Text style={estilos.puntoTitulo}>{p.titulo}</Text>
                <Text style={estilos.puntoTexto}>{p.texto}</Text>
              </View>
            </View>
          ))}
        </View>

        <Pressable
          onPress={() => Linking.openURL(urlAviso(actual.comunidadId))}
          style={({ pressed }) => [estilos.enlace, pressed && { opacity: 0.7 }]}
          accessibilityRole="link"
        >
          <Ionicons name="document-text-outline" size={20} color={colores.primario} />
          <Text style={estilos.enlaceTexto}>Leer el aviso de privacidad completo</Text>
          <Ionicons name="open-outline" size={18} color={colores.primario} />
        </Pressable>

        <Pressable
          onPress={() => setAcepto((v) => !v)}
          style={[estilos.casilla, acepto && estilos.casillaActiva]}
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
  cabeza: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: espacio.sm,
    marginTop: espacio.md,
  },
  sello: {
    width: 52,
    height: 52,
    borderRadius: radio.md,
    backgroundColor: colores.primario,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colores.primario,
    shadowOpacity: 0.35,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colores.verdeSuave,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  chipPunto: { width: 7, height: 7, borderRadius: 4, backgroundColor: colores.verde },
  chipTexto: { fontSize: 13, fontWeight: '700', color: colores.verde },
  textos: { gap: espacio.xs },
  titulo: { fontSize: 28, fontWeight: '700', color: colores.texto, letterSpacing: -0.4 },
  subtitulo: { fontSize: 16, color: colores.textoSuave, lineHeight: 22 },
  puntos: { gap: espacio.sm },
  punto: {
    flexDirection: 'row',
    gap: 14,
    alignItems: 'flex-start',
    borderWidth: 1,
    borderColor: colores.linea,
    borderRadius: radio.md,
    padding: 14,
    backgroundColor: colores.fondo,
  },
  icono: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: colores.primarioSuave,
    alignItems: 'center',
    justifyContent: 'center',
  },
  puntoTextos: { flex: 1, gap: 2 },
  puntoTitulo: { fontSize: 15, fontWeight: '700', color: colores.texto },
  puntoTexto: { fontSize: 14, color: colores.textoSuave, lineHeight: 20 },
  enlace: {
    flexDirection: 'row',
    gap: espacio.sm,
    alignItems: 'center',
    minHeight: 48,
    paddingHorizontal: 14,
    borderRadius: radio.md,
    backgroundColor: colores.primarioSuave,
  },
  enlaceTexto: { flex: 1, color: colores.primario, fontSize: 15, fontWeight: '600' },
  casilla: {
    flexDirection: 'row',
    gap: espacio.md,
    alignItems: 'center',
    backgroundColor: colores.superficie,
    borderWidth: 1,
    borderColor: colores.linea,
    borderRadius: radio.md,
    padding: espacio.md,
    minHeight: 56,
  },
  casillaActiva: { borderColor: colores.primario, backgroundColor: colores.primarioSuave },
  casillaTexto: { flex: 1, fontSize: 15, color: colores.texto },
  error: { color: colores.rojo, fontSize: 14 },
  botones: { gap: espacio.sm, marginTop: espacio.xs },
});
