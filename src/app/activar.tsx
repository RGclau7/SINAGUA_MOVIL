import Ionicons from '@expo/vector-icons/Ionicons';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Boton } from '../componentes/Boton';
import { letraCorreo } from '../formato';
import { activarCuenta, correoValido } from '../servicios/api';
import { colores, espacio, radio } from '../tema';

type Foto = { uri: string; tipo: string; nombre: string };

// JPG (el servidor acepta JPG o PNG; en iPhone «Compatible» convierte el HEIC) y no tan pesada (máximo 5 MB).
const OPCIONES_FOTO: ImagePicker.ImagePickerOptions = {
  mediaTypes: ['images'],
  quality: 0.5,
  exif: false,
  preferredAssetRepresentationMode: ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible,
};

function aFoto(a: ImagePicker.ImagePickerAsset): Foto {
  const png = a.mimeType === 'image/png' || a.uri.toLowerCase().split('?')[0].endsWith('.png');
  return { uri: a.uri, tipo: png ? 'image/png' : 'image/jpeg', nombre: png ? 'foto.png' : 'foto.jpg' };
}

// Primer acceso del cobrador o administrador desde el celular: el mismo paso que «Activar mi cuenta»
// del escritorio (PIN del correo, contraseña y foto). Al terminar le llega por correo su PIN de la app.
export default function PantallaActivar() {
  const params = useLocalSearchParams<{ correo?: string }>();
  const [correo, setCorreo] = useState(typeof params.correo === 'string' ? params.correo : '');
  const [pin, setPin] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [confirmacion, setConfirmacion] = useState('');
  const [foto, setFoto] = useState<Foto | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [listo, setListo] = useState(false);

  const completo = correoValido(correo) && pin.length === 6 && contrasena.length >= 10 && confirmacion.length > 0 && foto !== null;

  function elegirFoto() {
    Alert.alert('Tu foto', 'Una foto tuya o de tu identificación.', [
      { text: 'Tomar foto', onPress: tomarFoto },
      { text: 'Elegir de la galería', onPress: deGaleria },
      { text: 'Cancelar', style: 'cancel' },
    ]);
  }

  async function tomarFoto() {
    if (!(await ImagePicker.requestCameraPermissionsAsync()).granted) {
      Alert.alert('Sin permiso', 'Permite usar la cámara para tomar la foto.');
      return;
    }
    const r = await ImagePicker.launchCameraAsync(OPCIONES_FOTO);
    if (!r.canceled) setFoto(aFoto(r.assets[0]));
  }

  async function deGaleria() {
    if (!(await ImagePicker.requestMediaLibraryPermissionsAsync()).granted) {
      Alert.alert('Sin permiso', 'Permite usar tus fotos para elegir una.');
      return;
    }
    const r = await ImagePicker.launchImageLibraryAsync(OPCIONES_FOTO);
    if (!r.canceled) setFoto(aFoto(r.assets[0]));
  }

  async function activar() {
    if (!foto) return;
    if (contrasena !== confirmacion) {
      setError('Las dos contraseñas no son iguales.');
      return;
    }
    setError(null);
    setEnviando(true);
    try {
      await activarCuenta({ correo, pin, contrasena, confirmacion, foto });
      setListo(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo activar la cuenta.');
    } finally {
      setEnviando(false);
    }
  }

  if (listo) {
    return (
      <View style={estilos.listo}>
        <View style={estilos.icono}>
          <Ionicons name="checkmark" size={30} color={colores.verde} />
        </View>
        <Text style={estilos.titulo}>¡Tu cuenta está activada!</Text>
        <Text style={[estilos.suave, { textAlign: 'center' }]}>
          En unos minutos te llega el correo «SINAGUA: tu PIN para la app del celular». Escribe ese PIN con tu correo
          para entrar. En la computadora entras con tu correo y la contraseña que acabas de poner.
        </Text>
        <View style={{ marginTop: espacio.xl, alignSelf: 'stretch' }}>
          <Boton texto="Ir a entrar" onPress={() => router.back()} />
        </View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={estilos.contenido} keyboardShouldPersistTaps="handled">
        <Text style={estilos.suave}>
          Usa el PIN del correo «SINAGUA: activa tu cuenta». Si ya venció, pide al administrador que te lo reenvíe.
        </Text>

        <Text style={estilos.etiqueta}>Correo</Text>
        <TextInput
          style={[estilos.campo, { fontSize: letraCorreo(correo) }]}
          value={correo}
          onChangeText={(t) => setCorreo(t.replace(/\s/g, ''))}
          placeholder="tucorreo@ejemplo.com"
          placeholderTextColor="#9CA3AF"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          numberOfLines={1}
        />

        <Text style={estilos.etiqueta}>PIN para activar (6 números)</Text>
        <TextInput
          style={[estilos.campo, estilos.pin]}
          value={pin}
          onChangeText={(t) => setPin(t.replace(/\D/g, '').slice(0, 6))}
          placeholder="000000"
          placeholderTextColor="#9CA3AF"
          keyboardType="number-pad"
          maxLength={6}
        />

        <Text style={estilos.etiqueta}>Contraseña nueva (al menos 10 letras o números)</Text>
        <TextInput
          style={estilos.campo}
          value={contrasena}
          onChangeText={setContrasena}
          secureTextEntry
          autoCapitalize="none"
          autoCorrect={false}
          textContentType="newPassword"
        />

        <Text style={estilos.etiqueta}>Escríbela otra vez</Text>
        <TextInput
          style={estilos.campo}
          value={confirmacion}
          onChangeText={setConfirmacion}
          secureTextEntry
          autoCapitalize="none"
          autoCorrect={false}
          textContentType="newPassword"
        />

        <Text style={estilos.etiqueta}>Tu foto o la de tu identificación</Text>
        {foto ? (
          <Pressable onPress={elegirFoto}>
            <Image source={{ uri: foto.uri }} style={estilos.foto} />
            <Text style={[estilos.suave, { textAlign: 'center' }]}>Toca la foto para cambiarla</Text>
          </Pressable>
        ) : (
          <Pressable onPress={elegirFoto} style={estilos.agregarFoto}>
            <Ionicons name="camera-outline" size={26} color={colores.primario} />
            <Text style={estilos.suave}>Agregar foto</Text>
          </Pressable>
        )}

        {error ? <Text style={estilos.error}>{error}</Text> : null}
        <View style={{ marginTop: espacio.lg }}>
          <Boton texto="Activar mi cuenta" onPress={activar} cargando={enviando} desactivado={!completo} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const estilos = StyleSheet.create({
  contenido: { padding: espacio.lg, paddingBottom: espacio.xl * 2 },
  listo: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: espacio.lg },
  icono: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#DCFCE7',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: espacio.md,
  },
  titulo: { fontSize: 22, fontWeight: '700', color: colores.texto, marginBottom: espacio.sm },
  suave: { fontSize: 14, color: colores.textoSuave, marginTop: espacio.xs },
  etiqueta: { fontSize: 14, color: colores.texto, fontWeight: '600', marginTop: espacio.lg, marginBottom: espacio.xs },
  campo: {
    backgroundColor: colores.superficie,
    borderRadius: radio.md,
    paddingHorizontal: espacio.md,
    minHeight: 50,
    fontSize: 16,
    color: colores.texto,
    overflow: 'hidden',
  },
  pin: { letterSpacing: 6, fontSize: 20 },
  agregarFoto: {
    height: 110,
    borderRadius: radio.md,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colores.primario,
    alignItems: 'center',
    justifyContent: 'center',
  },
  foto: { width: '100%', height: 200, borderRadius: radio.md },
  error: { color: colores.rojo, fontSize: 14, marginTop: espacio.md },
});
