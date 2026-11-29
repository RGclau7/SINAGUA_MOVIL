import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Boton } from '../componentes/Boton';
import { letraCorreo } from '../formato';
import { pedirPinPersonal } from '../servicios/api';
import { colores, espacio, radio } from '../tema';

// ¿No encuentras tu PIN?: la familia, el cobrador o el administrador pide uno nuevo a su correo.
export default function PantallaPedirPin() {
  const [correo, setCorreo] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const valido = /^\S+@\S+\.\S+$/.test(correo.trim());

  async function pedir() {
    Keyboard.dismiss();
    setError(null);
    setEnviando(true);
    try {
      setMensaje(await pedirPinPersonal(correo));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo enviar. Inténtalo de nuevo.');
    } finally {
      setEnviando(false);
    }
  }

  if (mensaje) {
    return (
      <View style={estilos.contenido}>
        <View style={estilos.icono}>
          <Ionicons name="mail-outline" size={28} color={colores.primario} />
        </View>
        <Text style={estilos.titulo}>Revisa tu correo</Text>
        <Text style={estilos.suave}>{mensaje}</Text>
        <View style={{ marginTop: espacio.xl, alignSelf: 'stretch' }}>
          <Boton texto="Escribir mi PIN" onPress={() => router.back()} />
        </View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Pressable style={estilos.contenido} onPress={Keyboard.dismiss} accessible={false}>
        <Text style={estilos.titulo}>¿No encuentras tu PIN?</Text>
        <Text style={estilos.suave}>
          Escribe el correo que diste al registrarte. Te mandaremos un PIN nuevo y el anterior dejará de servir.
        </Text>
        <TextInput
          style={[estilos.campo, { fontSize: letraCorreo(correo) }]}
          value={correo}
          onChangeText={(t) => setCorreo(t.replace(/\s/g, ''))}
          numberOfLines={1}
          multiline={false}
          placeholder="tucorreo@ejemplo.com"
          placeholderTextColor="#9CA3AF"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoFocus
          returnKeyType="send"
          onSubmitEditing={() => valido && pedir()}
        />
        {error ? <Text style={estilos.error}>{error}</Text> : null}
        <View style={{ marginTop: espacio.lg, alignSelf: 'stretch' }}>
          <Boton texto="Enviarme un PIN nuevo" onPress={pedir} cargando={enviando} desactivado={!valido} />
        </View>
      </Pressable>
    </KeyboardAvoidingView>
  );
}

const estilos = StyleSheet.create({
  contenido: { flex: 1, padding: espacio.lg, alignItems: 'flex-start' },
  icono: {
    width: 56,
    height: 56,
    borderRadius: radio.md,
    backgroundColor: colores.primarioSuave,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: espacio.md,
  },
  titulo: { fontSize: 22, fontWeight: '700', color: colores.texto },
  suave: { fontSize: 15, color: colores.textoSuave, marginTop: espacio.sm, lineHeight: 21 },
  campo: {
    alignSelf: 'stretch',
    marginTop: espacio.lg,
    backgroundColor: colores.superficie,
    borderRadius: radio.md,
    paddingHorizontal: espacio.md,
    minHeight: 52,
    fontSize: 16,
    color: colores.texto,
    overflow: 'hidden',
  },
  error: { color: colores.rojo, fontSize: 14, marginTop: espacio.sm },
});
