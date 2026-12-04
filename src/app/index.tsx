import Ionicons from '@expo/vector-icons/Ionicons';
import { Redirect, router } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import type { TextInputInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AvisoTarda } from '../componentes/AvisoTarda';
import { CONFIG } from '../config';
import { letraCorreo } from '../formato';
import { correoValido, cuentaSinActivar, entrar, segundosDeBloqueo, urlAviso, urlEliminarCuenta } from '../servicios/api';
import { useSesion } from '../sesion';
import { colores, espacio, radio } from '../tema';

// El último correo con el que se entró: así no hay que escribirlo cada vez.
const CLAVE_CORREO = 'sinagua.correo';

function mmss(segundos: number): string {
  const m = Math.floor(segundos / 60);
  const s = segundos % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export default function PantallaEntrar() {
  const { cargando: cargandoSesion, sesion, iniciar } = useSesion();
  const [correo, setCorreo] = useState('');
  const [pin, setPin] = useState('');
  // El servidor dijo que esta cuenta del personal aún no está activada: se ofrece activarla aquí.
  const [porActivar, setPorActivar] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);
  // Hora (en ms) hasta la que el servidor no deja entrar con este correo, tras 5 PIN incorrectos.
  const [bloqueadoHasta, setBloqueadoHasta] = useState<number | null>(null);
  const [ahora, setAhora] = useState(Date.now());
  const campo = useRef<TextInputInstance>(null);
  const campoCorreo = useRef<TextInputInstance>(null);

  // Recupera el último correo; si ya lo tiene, el cursor va directo al PIN.
  useEffect(() => {
    SecureStore.getItemAsync(CLAVE_CORREO)
      .then((guardado) => {
        if (guardado) setCorreo(guardado);
        setTimeout(() => (guardado ? campo : campoCorreo).current?.focus(), 300);
      })
      .catch(() => setTimeout(() => campoCorreo.current?.focus(), 300));
  }, []);

  // Cuenta regresiva del bloqueo.
  useEffect(() => {
    if (bloqueadoHasta === null) return;
    const reloj = setInterval(() => {
      const t = Date.now();
      setAhora(t);
      if (t >= bloqueadoHasta) {
        setBloqueadoHasta(null);
        setError(null);
      }
    }, 1000);
    return () => clearInterval(reloj);
  }, [bloqueadoHasta]);

  if (cargandoSesion) {
    return (
      <View style={estilos.centro}>
        <ActivityIndicator color={colores.primario} />
        <AvisoTarda activo />
      </View>
    );
  }
  if (sesion) return <Redirect href={sesion.avisoPendiente ? '/aviso' : sesion.tipo === 'personal' ? '/personal' : '/inicio'} />;

  const bloqueado = bloqueadoHasta !== null && ahora < bloqueadoHasta;
  const restante = bloqueado ? Math.max(0, Math.ceil((bloqueadoHasta - ahora) / 1000)) : 0;

  async function probar(valor: string) {
    if (!correoValido(correo)) {
      setError('Primero escribe tu correo.');
      setPin('');
      campoCorreo.current?.focus();
      return;
    }
    setError(null);
    setCargando(true);
    try {
      const nueva = await entrar(correo, valor);
      await SecureStore.setItemAsync(CLAVE_CORREO, correo.trim().toLowerCase()).catch(() => undefined);
      await iniciar(nueva);
      router.replace(nueva.avisoPendiente ? '/aviso' : nueva.tipo === 'personal' ? '/personal' : '/inicio');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo entrar.');
      setPin('');
      if (cuentaSinActivar(e)) {
        setPorActivar(true);
        Keyboard.dismiss();
        return;
      }
      const segundos = segundosDeBloqueo(e);
      if (segundos !== null) {
        setAhora(Date.now());
        setBloqueadoHasta(Date.now() + segundos * 1000);
        Keyboard.dismiss();
      } else {
        campo.current?.focus();
      }
    } finally {
      setCargando(false);
    }
  }

  function cambiar(texto: string) {
    if (bloqueado) return;
    const limpio = texto.replace(/\D/g, '').slice(0, CONFIG.LONGITUD_PIN);
    setPin(limpio);
    if (error) setError(null);
    setPorActivar(false);
    if (limpio.length === CONFIG.LONGITUD_PIN) probar(limpio);
  }

  function cambiarCorreo(texto: string) {
    setCorreo(texto.replace(/\s/g, ''));
    if (error && !bloqueado) setError(null);
    setPorActivar(false);
  }

  return (
    <SafeAreaView style={estilos.fondo}>
      <KeyboardAvoidingView style={estilos.contenido} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {/* Tocar fuera de los campos baja el teclado. */}
        <Pressable style={StyleSheet.absoluteFill} onPress={Keyboard.dismiss} accessible={false} />
        <View style={estilos.logo}>
          <Ionicons name="water" size={28} color={colores.primario} />
        </View>
        <Text style={estilos.marca}>SINAGUA</Text>
        <Text style={estilos.subtitulo}>Escribe tu correo y tu PIN</Text>

        <TextInput
          ref={campoCorreo}
          style={[estilos.correo, { fontSize: letraCorreo(correo) }, correo.length > 30 && estilos.correoLargo]}
          value={correo}
          numberOfLines={1}
          multiline={false}
          onChangeText={cambiarCorreo}
          placeholder="tucorreo@ejemplo.com"
          placeholderTextColor="#9CA3AF"
          keyboardType="email-address"
          textContentType="emailAddress"
          autoComplete="email"
          autoCapitalize="none"
          autoCorrect={false}
          editable={!cargando}
          returnKeyType="next"
          onSubmitEditing={() => campo.current?.focus()}
          accessibilityLabel="Correo"
        />

        <Pressable
          style={[estilos.cajas, bloqueado && estilos.cajasBloqueadas]}
          disabled={bloqueado}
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
                style={[estilos.caja, actual && !bloqueado && estilos.cajaActual, error && estilos.cajaError]}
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
          editable={!cargando && !bloqueado}
          textContentType="oneTimeCode"
          returnKeyType="done"
          onSubmitEditing={Keyboard.dismiss}
          style={estilos.oculto}
          caretHidden
        />

        <View style={estilos.estado}>
          {cargando ? <ActivityIndicator color={colores.primario} /> : null}
          <AvisoTarda activo={cargando} />
          {bloqueado ? (
            <View style={estilos.bloqueo}>
              <Ionicons name="lock-closed" size={20} color={colores.rojo} />
              <Text style={estilos.bloqueoTitulo}>Entrada bloqueada por seguridad</Text>
              {error ? <Text style={estilos.bloqueoTexto}>{error}</Text> : null}
              <Text style={estilos.bloqueoReloj}>Podrás intentar de nuevo en {mmss(restante)}</Text>
            </View>
          ) : error ? (
            <Text style={estilos.error}>{error}</Text>
          ) : null}
          {porActivar ? (
            <Pressable
              onPress={() => router.push({ pathname: '/activar', params: { correo: correo.trim().toLowerCase() } })}
              style={estilos.activar}
              accessibilityRole="button"
            >
              <Text style={estilos.activarTexto}>Activar mi cuenta</Text>
            </Pressable>
          ) : null}
        </View>
      </KeyboardAvoidingView>

      <Pressable onPress={() => router.push('/pedir-pin')} hitSlop={10} style={estilos.personal}>
        <Text style={estilos.personalTexto}>¿No encuentras tu PIN?</Text>
      </Pressable>
      <Pressable
        onPress={() => router.push({ pathname: '/activar', params: { correo: correo.trim().toLowerCase() } })}
        hitSlop={10}
        style={estilos.nuevo}
      >
        <Text style={estilos.nuevoTexto}>¿Eres cobrador o administrador nuevo? Activa tu cuenta</Text>
      </Pressable>
      <Pressable onPress={() => Linking.openURL(urlAviso())} hitSlop={10} style={estilos.aviso} accessibilityRole="link">
        <Text style={estilos.avisoTexto}>Aviso de privacidad</Text>
      </Pressable>
      <Pressable onPress={() => Linking.openURL(urlEliminarCuenta())} hitSlop={10} style={estilos.aviso} accessibilityRole="link">
        <Text style={estilos.avisoTexto}>Eliminar mi cuenta</Text>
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
  correo: {
    alignSelf: 'stretch',
    maxWidth: 340,
    width: '100%',
    marginHorizontal: 'auto',
    marginTop: espacio.xl,
    backgroundColor: colores.superficie,
    borderRadius: radio.md,
    paddingHorizontal: espacio.md,
    minHeight: 52,
    fontSize: 16,
    color: colores.texto,
    textAlign: 'center',
    overflow: 'hidden',
  },
  // Con un correo muy largo, alineado a la izquierda se desplaza dentro del recuadro en vez de salirse.
  correoLargo: { textAlign: 'left' },
  cajas: { flexDirection: 'row', gap: 10, marginTop: espacio.md },
  cajasBloqueadas: { opacity: 0.4 },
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
  bloqueo: {
    maxWidth: 340,
    alignItems: 'center',
    gap: espacio.xs,
    backgroundColor: colores.rojoSuave,
    borderRadius: radio.md,
    padding: espacio.md,
  },
  bloqueoTitulo: { color: colores.rojo, fontSize: 15, fontWeight: '700', textAlign: 'center' },
  bloqueoTexto: { color: colores.texto, fontSize: 14, textAlign: 'center', lineHeight: 20 },
  bloqueoReloj: { color: colores.rojo, fontSize: 14, fontWeight: '600', marginTop: espacio.xs, fontVariant: ['tabular-nums'] },
  personal: { alignSelf: 'center', padding: espacio.md, paddingBottom: espacio.xs },
  nuevo: { alignSelf: 'center', paddingHorizontal: espacio.lg, paddingBottom: espacio.md },
  nuevoTexto: { color: colores.textoSuave, fontSize: 13, textAlign: 'center' },
  activar: {
    marginTop: espacio.md,
    backgroundColor: colores.primario,
    borderRadius: radio.md,
    paddingVertical: espacio.sm + 2,
    paddingHorizontal: espacio.lg,
  },
  activarTexto: { color: colores.blanco, fontSize: 15, fontWeight: '600' },
  personalTexto: { color: colores.primario, fontSize: 15, fontWeight: '500' },
  aviso: { alignSelf: 'center', paddingBottom: espacio.md },
  avisoTexto: { color: colores.textoSuave, fontSize: 13, textDecorationLine: 'underline' },
});
