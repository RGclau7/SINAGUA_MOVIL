import Ionicons from '@expo/vector-icons/Ionicons';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Boton } from '../componentes/Boton';
import { TIPOS_REPORTE } from '../reportes';
import { enviarReporte, ErrorApi } from '../servicios/api';
import { useFamilia } from '../sesion';
import { colores, espacio, radio } from '../tema';
import type { TipoReporte } from '../tipos';

type Ubicacion = { latitud?: number; longitud?: number; descripcion: string };
type Foto = { uri: string; tipo?: string | null; nombre?: string | null };

// Fotos en JPEG (el iPhone guarda HEIC; "Compatible" lo convierte) y no tan pesadas.
const OPCIONES_FOTO: ImagePicker.ImagePickerOptions = {
  mediaTypes: ['images'],
  quality: 0.4,
  exif: false,
  preferredAssetRepresentationMode: ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible,
};

// Nombre y tipo coherentes para el servidor (a veces el teléfono no los manda).
function aFoto(a: ImagePicker.ImagePickerAsset): Foto {
  const ext = (a.uri.split('?')[0].split('.').pop() ?? 'jpg').toLowerCase();
  const tipo = a.mimeType ?? (ext === 'png' ? 'image/png' : ext === 'heic' || ext === 'heif' ? 'image/heic' : 'image/jpeg');
  const sub = tipo.split('/')[1] === 'jpeg' ? 'jpg' : tipo.split('/')[1];
  const nombre = a.fileName && a.fileName.includes('.') ? a.fileName : `foto.${sub}`;
  return { uri: a.uri, tipo, nombre };
}

export default function PantallaNuevoReporte() {
  const ctx = useFamilia();
  const [tipo, setTipo] = useState<TipoReporte | null>(null);
  const [descripcion, setDescripcion] = useState('');
  const [foto, setFoto] = useState<Foto | undefined>();
  const [ubicacion, setUbicacion] = useState<Ubicacion>({ descripcion: ctx?.familia.direccion ?? '' });
  const [buscando, setBuscando] = useState(false);
  const [enviando, setEnviando] = useState(false);

  if (!ctx) return <Redirect href="/" />;
  const { sesion, ponerReporte } = ctx;

  function elegirFoto() {
    Alert.alert('Agregar foto', undefined, [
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
      Alert.alert('Sin permiso', 'Permite usar tus fotos para adjuntar una.');
      return;
    }
    const r = await ImagePicker.launchImageLibraryAsync(OPCIONES_FOTO);
    if (!r.canceled) setFoto(aFoto(r.assets[0]));
  }

  async function usarUbicacion() {
    setBuscando(true);
    try {
      if (!(await Location.requestForegroundPermissionsAsync()).granted) {
        Alert.alert('Sin permiso', 'Permite usar tu ubicación o escribe la referencia.');
        return;
      }
      const { coords } = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      let descripcion = `${coords.latitude.toFixed(5)}, ${coords.longitude.toFixed(5)}`;
      try {
        const [d] = await Location.reverseGeocodeAsync(coords);
        const texto = [d?.street && `${d.street} ${d.streetNumber ?? ''}`.trim(), d?.district].filter(Boolean).join(', ');
        if (texto) descripcion = texto;
      } catch {
        // Sin internet se quedan las coordenadas.
      }
      setUbicacion({ latitud: coords.latitude, longitud: coords.longitude, descripcion });
    } catch {
      Alert.alert('No se encontró tu ubicación', 'Revisa que el GPS esté encendido.');
    } finally {
      setBuscando(false);
    }
  }

  const listo = tipo !== null && descripcion.trim().length >= 5 && ubicacion.descripcion.trim() !== '';

  async function enviar(conFoto = true) {
    if (!tipo) return;
    setEnviando(true);
    try {
      const { reporte: nuevo, fotoGuardada } = await enviarReporte(sesion.token, {
        tipo,
        descripcion: descripcion.trim(),
        ubicacion: ubicacion.descripcion.trim(),
        latitud: ubicacion.latitud,
        longitud: ubicacion.longitud,
        foto: conFoto ? foto : undefined,
      });
      ponerReporte(nuevo);
      if (!fotoGuardada) {
        Alert.alert('Reporte enviado sin foto', 'El comité ya recibió tu reporte, pero la foto no se pudo guardar. Puedes describirla en la conversación.');
      }
      // Se abre la conversación del reporte para seguirlo con el comité.
      router.replace(`/reporte/${nuevo.id}`);
    } catch (e) {
      const mensaje = e instanceof Error ? e.message : 'Inténtalo de nuevo.';
      const sinRespuesta = e instanceof ErrorApi && e.status === 0;
      if (conFoto && foto && sinRespuesta) {
        // Con datos lentos la foto a veces no alcanza a subir: se ofrece mandarlo sin ella.
        Alert.alert('No se pudo enviar con la foto', `${mensaje}\n\n¿Lo mandamos sin la foto?`, [
          { text: 'Cancelar', style: 'cancel' },
          { text: 'Enviar sin foto', onPress: () => enviar(false) },
        ]);
      } else {
        Alert.alert('No se pudo enviar', mensaje);
      }
    } finally {
      setEnviando(false);
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={estilos.contenido} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
        <Text style={estilos.etiqueta}>¿Qué pasa?</Text>
        <View style={estilos.tipos}>
          {TIPOS_REPORTE.map((t) => {
            const activo = tipo === t.valor;
            return (
              <Pressable key={t.valor} onPress={() => setTipo(t.valor)} style={[estilos.chip, activo && estilos.chipActivo]}>
                <Ionicons name={t.icono} size={18} color={activo ? colores.blanco : colores.texto} />
                <Text style={[estilos.chipTexto, activo && { color: colores.blanco }]}>{t.texto}</Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={estilos.etiqueta}>Cuéntanos</Text>
        <TextInput
          style={[estilos.campo, estilos.area]}
          value={descripcion}
          onChangeText={setDescripcion}
          placeholder={tipo === 'otro' ? 'Cuéntanos qué pasa' : 'Describe el problema o tu idea'}
          placeholderTextColor="#9CA3AF"
          multiline
        />

        <Text style={estilos.etiqueta}>Dónde</Text>
        <View style={estilos.campoConBoton}>
          <TextInput
            style={[estilos.campo, { flex: 1 }]}
            value={ubicacion.descripcion}
            onChangeText={(t) => setUbicacion({ descripcion: t })}
            placeholder="Calle o referencia"
            placeholderTextColor="#9CA3AF"
          />
          <Pressable onPress={usarUbicacion} style={estilos.botonIcono} disabled={buscando} accessibilityLabel="Usar mi ubicación">
            {buscando ? (
              <ActivityIndicator size="small" color={colores.primario} />
            ) : (
              <Ionicons name={ubicacion.latitud != null ? 'location' : 'locate-outline'} size={22} color={colores.primario} />
            )}
          </Pressable>
        </View>

        <Text style={estilos.etiqueta}>Foto (opcional)</Text>
        {foto ? (
          <View>
            <Image source={{ uri: foto.uri }} style={estilos.foto} />
            <Pressable onPress={() => setFoto(undefined)} style={estilos.quitar} accessibilityLabel="Quitar foto">
              <Ionicons name="close" size={18} color={colores.blanco} />
            </Pressable>
          </View>
        ) : (
          <Pressable onPress={elegirFoto} style={estilos.agregarFoto}>
            <Ionicons name="camera-outline" size={22} color={colores.textoSuave} />
            <Text style={estilos.suave}>Agregar foto</Text>
          </Pressable>
        )}

        <View style={{ marginTop: espacio.xl }}>
          <Boton texto="Enviar" onPress={() => enviar()} cargando={enviando} desactivado={!listo} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const estilos = StyleSheet.create({
  contenido: { padding: espacio.lg, paddingBottom: espacio.xl },
  etiqueta: { fontSize: 14, fontWeight: '600', color: colores.textoSuave, marginTop: espacio.lg, marginBottom: espacio.sm },
  suave: { fontSize: 15, color: colores.textoSuave },
  tipos: { flexDirection: 'row', flexWrap: 'wrap', gap: espacio.sm },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: colores.superficie,
  },
  chipActivo: { backgroundColor: colores.primario },
  chipTexto: { fontSize: 14, fontWeight: '500', color: colores.texto },
  campo: {
    backgroundColor: colores.superficie,
    borderRadius: radio.md,
    paddingHorizontal: espacio.md,
    minHeight: 50,
    fontSize: 16,
    color: colores.texto,
  },
  area: { minHeight: 110, paddingTop: 14, textAlignVertical: 'top' },
  campoConBoton: { flexDirection: 'row', gap: espacio.sm },
  botonIcono: {
    width: 50,
    height: 50,
    borderRadius: radio.md,
    backgroundColor: colores.primarioSuave,
    alignItems: 'center',
    justifyContent: 'center',
  },
  agregarFoto: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacio.sm,
    height: 50,
    paddingHorizontal: espacio.md,
    borderRadius: radio.md,
    backgroundColor: colores.superficie,
  },
  foto: { width: '100%', height: 180, borderRadius: radio.md },
  quitar: {
    position: 'absolute',
    top: espacio.sm,
    right: espacio.sm,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(17,24,39,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
