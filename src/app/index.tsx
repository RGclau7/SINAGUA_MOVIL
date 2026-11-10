import Ionicons from '@expo/vector-icons/Ionicons';
import { Redirect, router } from 'expo-router';
import { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import type { TextInputInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CONFIG } from '../config';
import { entrar } from '../servicios/api';
import { useSesion } from '../sesion';
import { colores, espacio, radio } from '../tema';

export default function PantallaEntrar() {
  const { cargando: cargandoSesion, sesion, iniciar } = useSesion();
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);
  const campo = useRef<TextInputInstance>(null);

  if (cargandoSesion) {
    return (
      <View style={estilos.centro}>
        <ActivityIndicator color={colores.primario} />
      </View>
    );
  }
  if (sesion) return <Redirect href={sesion.tipo === 'personal' ? '/personal' : '/inicio'} />;

  async function probar(valor: string) {
    setError(null);
    setCargando(true);
    try {
      const nueva = await entrar(valor);
      await iniciar(nueva);
      router.replace(nueva.tipo === 'personal' ? '/personal' : '/inicio');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo entrar.');
      setPin('');
      campo.current?.focus();
    } finally {
      setCargando(false);
    }
  }

  function cambiar(texto: string) {
    const limpio = texto.replace(/\D/g, '').slice(0, CONFIG.LONGITUD_PIN);
    setPin(limpio);
    if (error) setError(null);
    if (limpio.length === CONFIG.LONGITUD_PIN) probar(limpio);
  }

  return (
    <SafeAreaView style={estilos.fondo}>
      <KeyboardAvoidingView style={estilos.contenido} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {/* Tocar fuera de las cajas baja el teclado. */}
        <Pressable style={StyleSheet.absoluteFill} onPress={Keyboard.dismiss} accessible={false} />
        <View style={estilos.logo}>
          <Ionicons name="water" size={28} color={colores.primario} />
        </View>
        <Text style={estilos.marca}>SINAGUA</Text>
        <Text style={estilos.subtitulo}>Escribe tu PIN</Text>

        <Pressable
          style={estilos.cajas}
          onPress={() => {
            // Si el teclado ya estaba abierto, focus() no lo vuelve a mostrar: se quita y se pone.
            campo.current?.blur();
            setTimeout(() => campo.current?.focus(), 50);
          }}
        >
          {Array.from({ length: CONFIG.LONGITUD_PIN }).map((_, i) => {
            const lleno = i < pin.length;
            const actual = i === pin.length;
            return (
              <View
                key={i}
                style={[estilos.caja, actual && estilos.cajaActual, error && estilos.cajaError]}
              >
                {lleno ? <View style={estilos.punto} /> : null}
              </View>
            );
          })}
        </Pressable>

        <TextInput
          ref={campo}
          value={pin}
          onChangeText={cambiar}
          keyboardType="number-pad"
          maxLength={CONFIG.LONGITUD_PIN}
          autoFocus
          editable={!cargando}
          textContentType="oneTimeCode"
          returnKeyType="done"
          onSubmitEditing={Keyboard.dismiss}
          style={estilos.oculto}
          caretHidden
        />

        <View style={estilos.estado}>
          {cargando ? <ActivityIndicator color={colores.primario} /> : null}
          {error ? <Text style={estilos.error}>{error}</Text> : null}
        </View>
      </KeyboardAvoidingView>

      <Pressable onPress={() => router.push('/pedir-pin')} hitSlop={10} style={estilos.personal}>
        <Text style={estilos.personalTexto}>¿No encuentras tu PIN?</Text>
      </Pressable>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  fondo: { flex: 1, backgroundColor: colores.fondo },
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colores.fondo },
  contenido: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: espacio.lg },
  logo: {
    width: 56,
    height: 56,
    borderRadius: radio.md,
    backgroundColor: colores.primarioSuave,
    alignItems: 'center',
    justifyContent: 'center',
  },
  marca: { marginTop: espacio.md, fontSize: 22, fontWeight: '700', color: colores.texto, letterSpacing: 1 },
  subtitulo: { marginTop: espacio.sm, fontSize: 15, color: colores.textoSuave, textAlign: 'center' },
  cajas: { flexDirection: 'row', gap: 10, marginTop: espacio.xl },
  caja: {
    width: 44,
    height: 54,
    borderRadius: radio.sm + 2,
    backgroundColor: colores.superficie,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  cajaActual: { borderColor: colores.primario },
  cajaError: { borderColor: colores.rojo },
  punto: { width: 12, height: 12, borderRadius: 6, backgroundColor: colores.texto },
  oculto: { position: 'absolute', opacity: 0, width: 1, height: 1 },
  estado: { minHeight: 48, marginTop: espacio.lg, alignItems: 'center', justifyContent: 'center' },
  error: { color: colores.rojo, fontSize: 14, textAlign: 'center' },
  personal: { alignSelf: 'center', padding: espacio.md },
  personalTexto: { color: colores.primario, fontSize: 15, fontWeight: '500' },
});
