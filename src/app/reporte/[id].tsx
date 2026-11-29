import Ionicons from '@expo/vector-icons/Ionicons';
import { Redirect, Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Insignia } from '../../componentes/Insignia';
import { fechaHora } from '../../formato';
import { ESTADOS_REPORTE, textoEstado, textoTipo } from '../../reportes';
import { enviarMensaje, ErrorApi, obtenerMensajes, responderReporte, urlFoto } from '../../servicios/api';
import { escucharReporte } from '../../servicios/tiempoReal';
import { useSesion } from '../../sesion';
import { colores, espacio, radio } from '../../tema';
import type { EstadoReporte, Mensaje } from '../../tipos';

const ESTADOS: EstadoReporte[] = ['recibido', 'en_revision', 'resuelto'];

// Conversación en vivo de un reporte entre la familia y el comité (tipo WhatsApp).
export default function PantallaConversacion() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { sesion, reportes, ponerReporte, cambiarReporte, salir } = useSesion();
  const reporte = reportes.find((r) => r.id === id);

  const [mensajes, setMensajes] = useState<Mensaje[] | null>(null);
  const [texto, setTexto] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [enVivo, setEnVivo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [verDetalle, setVerDetalle] = useState(false);
  const lista = useRef<FlatList<Mensaje>>(null);

  // Agrega mensajes sin repetir (el mismo puede llegar por la API y por el WebSocket).
  const agregar = useCallback((nuevos: Mensaje[]) => {
    setMensajes((prev) => {
      const todos = [...(prev ?? [])];
      for (const m of nuevos) if (!todos.some((x) => x.id === m.id)) todos.push(m);
      return todos.sort((a, b) => a.fecha.localeCompare(b.fecha));
    });
  }, []);

  // La sesión venció: se avisa una vez y se vuelve a la pantalla de entrada.
  const avisado = useRef(false);
  const sesionVencida = useCallback(() => {
    if (avisado.current) return;
    avisado.current = true;
    Alert.alert('Vuelve a entrar', 'Tu sesión terminó. Entra otra vez con tu correo y tu PIN.');
    salir();
  }, [salir]);

  const cargar = useCallback(async () => {
    if (!sesion || !id) return;
    try {
      agregar(await obtenerMensajes(sesion, id));
      setError(null);
    } catch (e) {
      if (e instanceof ErrorApi && e.status === 401) return sesionVencida();
      setError(e instanceof Error ? e.message : 'No se pudo cargar la conversación.');
      setMensajes((prev) => prev ?? []);
    }
  }, [sesion, id, agregar, sesionVencida]);

  // Mensajes en vivo; si no hay conexión en vivo, se revisa cada 10 segundos.
  useEffect(() => {
    if (!sesion || !id) return;
    cargar();
    // Al abrir la conversación ya no hay nada sin leer.
    cambiarReporte(id, { noLeidos: 0 });
    const dejar = escucharReporte(sesion, id, {
      mensaje: (m) => {
        agregar([m]);
        cambiarReporte(id, { ultimoMensaje: { autor: m.autor, texto: m.texto, fecha: m.fecha } });
      },
      estado: ({ estado, respondidoPor }) => cambiarReporte(id, { estado, respondidoPor }),
      sesionVencida,
      conexion: (conectado) => {
        setEnVivo(conectado);
        if (conectado) cargar();
      },
    });
    return () => {
      dejar();
      // Lo que llegó en vivo mientras estaba abierta también queda leído en el servidor.
      obtenerMensajes(sesion, id).catch(() => undefined);
      cambiarReporte(id, { noLeidos: 0 });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sesion?.token, id]);

  useEffect(() => {
    if (enVivo) return;
    const t = setInterval(cargar, 10000);
    return () => clearInterval(t);
  }, [enVivo, cargar]);

  if (!sesion) return <Redirect href="/" />;
  if (!reporte) return <Redirect href={sesion.tipo === 'personal' ? '/personal' : '/reportes'} />;

  const esPersonal = sesion.tipo === 'personal';
  const esMio = (m: Mensaje) =>
    esPersonal ? m.autor === 'personal' && m.userId === sesion.usuario.id : m.autor === 'familia';
  const e = ESTADOS_REPORTE[reporte.estado];

  async function mandar() {
    const limpio = texto.trim();
    if (!limpio || !sesion || !reporte) return;
    setEnviando(true);
    try {
      const m = await enviarMensaje(sesion, reporte.id, limpio);
      agregar([m]);
      setTexto('');
      cambiarReporte(reporte.id, {
        ultimoMensaje: { autor: m.autor, texto: m.texto, fecha: m.fecha },
        // Al contestar, queda «En proceso» a nombre de quien contestó (el servidor hace lo mismo).
        ...(esPersonal && reporte.estado === 'recibido' ? { estado: 'en_revision' as const, respondidoPor: sesion.usuario.nombre } : {}),
      });
    } catch (err) {
      if (err instanceof ErrorApi && err.status === 401) return sesionVencida();
      Alert.alert('No se envió', err instanceof Error ? err.message : 'Inténtalo de nuevo.');
    } finally {
      setEnviando(false);
    }
  }

  async function cambiarEstado(estado: EstadoReporte) {
    if (!sesion || !reporte || estado === reporte.estado) return;
    try {
      ponerReporte(await responderReporte(sesion.token, reporte.id, estado, ''));
    } catch (err) {
      Alert.alert('No se pudo cambiar', err instanceof Error ? err.message : 'Inténtalo de nuevo.');
    }
  }

  function abrirMapa() {
    if (!reporte || reporte.latitud == null || reporte.longitud == null) return;
    const { latitud: la, longitud: lo } = reporte;
    const url = Platform.OS === 'ios' ? `http://maps.apple.com/?ll=${la},${lo}&q=Reporte` : `https://www.google.com/maps/search/?api=1&query=${la},${lo}`;
    Linking.openURL(url);
  }

  const titulo = esPersonal ? (reporte.familia ?? textoTipo(reporte.tipo)) : textoTipo(reporte.tipo);

  const detalle = (
    <View style={estilos.detalle}>
      <Pressable onPress={() => setVerDetalle((v) => !v)} style={estilos.detalleArriba}>
        <View style={{ flex: 1 }}>
          <Text style={estilos.detalleTipo}>
            {textoTipo(reporte.tipo)} · {fechaHora(reporte.fecha)}
          </Text>
          <Text style={estilos.detalleTexto} numberOfLines={verDetalle ? undefined : 2}>
            {reporte.descripcion}
          </Text>
        </View>
        <Ionicons name={verDetalle ? 'chevron-up' : 'chevron-down'} size={18} color={colores.textoSuave} />
      </Pressable>
      {verDetalle ? (
        <View style={{ gap: espacio.sm, marginTop: espacio.sm }}>
          <Pressable onPress={abrirMapa} disabled={reporte.latitud == null} style={estilos.lugar}>
            <Ionicons name="location-outline" size={16} color={colores.primario} />
            <Text style={[estilos.lugarTexto, reporte.latitud != null && { color: colores.primario }]}>
              {reporte.ubicacion}
              {esPersonal && reporte.domicilio ? ` · ${reporte.domicilio}` : ''}
            </Text>
          </Pressable>
          {reporte.tieneFoto ? (
            <Image
              source={{ uri: urlFoto(sesion, reporte.id), headers: { Authorization: `Bearer ${sesion.token}` } }}
              style={estilos.foto}
              resizeMode="cover"
            />
          ) : null}
        </View>
      ) : null}
      {esPersonal ? (
        <Text style={estilos.quien}>
          {reporte.estado === 'recibido'
            ? 'Nadie lo atiende aún.'
            : reporte.estado === 'resuelto'
              ? `Lo resolvió ${reporte.respondidoPor ?? 'el comité'}.`
              : reporte.respondidoPor === sesion.usuario.nombre
                ? 'Tú lo estás atendiendo.'
                : `Lo está atendiendo ${reporte.respondidoPor ?? 'alguien del comité'}.`}
        </Text>
      ) : null}
      {esPersonal && reporte.estado === 'recibido' ? (
        <Pressable onPress={() => cambiarEstado('en_revision')} style={estilos.tomar} accessibilityRole="button">
          <Ionicons name="hand-left-outline" size={18} color={colores.blanco} />
          <Text style={estilos.tomarTexto}>Me hago cargo</Text>
        </Pressable>
      ) : null}
      {esPersonal ? (
        <View style={estilos.estados}>
          {ESTADOS.map((es) => {
            const activo = reporte.estado === es;
            const st = ESTADOS_REPORTE[es];
            return (
              <Pressable
                key={es}
                onPress={() => cambiarEstado(es)}
                style={[estilos.estado, activo && { backgroundColor: st.fondo, borderColor: st.color }]}
              >
                <Text style={[estilos.estadoTexto, activo && { color: st.color }]}>{st.texto}</Text>
              </Pressable>
            );
          })}
        </View>
      ) : (
        <View style={{ marginTop: espacio.sm }}>
          <Insignia texto={textoEstado(reporte)} color={e.color} fondo={e.fondo} />
        </View>
      )}
    </View>
  );

  return (
    <SafeAreaView style={estilos.fondo} edges={['bottom']}>
      <Stack.Screen
        options={{
          title: titulo,
          headerRight: () => (
            <View style={estilos.vivo}>
              <View style={[estilos.punto, { backgroundColor: enVivo ? colores.verde : '#C4C9D0' }]} />
              <Text style={estilos.vivoTexto}>{enVivo ? 'En vivo' : 'Conectando'}</Text>
            </View>
          ),
        }}
      />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={Platform.OS === 'ios' ? 100 : 0}>
        {detalle}
        {mensajes === null ? (
          <View style={estilos.centro}>
            <ActivityIndicator color={colores.primario} />
          </View>
        ) : (
          <FlatList
            ref={lista}
            data={mensajes}
            keyExtractor={(m) => m.id}
            contentContainerStyle={estilos.mensajes}
            keyboardDismissMode="interactive"
            keyboardShouldPersistTaps="handled"
            onContentSizeChange={() => lista.current?.scrollToEnd({ animated: true })}
            ListEmptyComponent={
              <Text style={estilos.vacio}>
                {esPersonal ? 'Escríbele a la familia para avisarle qué van a hacer.' : 'Aquí te contestará el comité. También puedes escribirles.'}
              </Text>
            }
            ListFooterComponent={error ? <Text style={estilos.error}>{error}</Text> : undefined}
            renderItem={({ item, index }) => {
              const mio = esMio(item);
              const anterior = mensajes[index - 1];
              const mostrarNombre = !mio && (!anterior || anterior.autor !== item.autor || anterior.userId !== item.userId);
              return (
                <View style={[estilos.burbuja, mio ? estilos.mia : estilos.suya]}>
                  {mostrarNombre && item.nombre ? <Text style={estilos.nombre}>{item.nombre}</Text> : null}
                  <Text style={[estilos.texto, mio && { color: colores.blanco }]}>{item.texto}</Text>
                  <Text style={[estilos.hora, mio && { color: 'rgba(255,255,255,0.75)' }]}>{fechaHora(item.fecha).split(', ')[1]}</Text>
                </View>
              );
            }}
          />
        )}
        <View style={estilos.barra}>
          <TextInput
            style={estilos.campo}
            value={texto}
            onChangeText={setTexto}
            placeholder="Escribe un mensaje"
            placeholderTextColor="#9CA3AF"
            multiline
            maxLength={2000}
          />
          <Pressable
            onPress={mandar}
            disabled={enviando || texto.trim() === ''}
            style={[estilos.enviar, texto.trim() === '' && { opacity: 0.4 }]}
            accessibilityLabel="Enviar"
          >
            {enviando ? <ActivityIndicator color={colores.blanco} size="small" /> : <Ionicons name="send" size={18} color={colores.blanco} />}
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  fondo: { flex: 1, backgroundColor: colores.fondo },
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  detalle: { paddingHorizontal: espacio.lg, paddingBottom: espacio.md, borderBottomWidth: 1, borderBottomColor: colores.linea },
  detalleArriba: { flexDirection: 'row', gap: espacio.sm, alignItems: 'flex-start' },
  detalleTipo: { fontSize: 13, color: colores.textoSuave },
  detalleTexto: { fontSize: 15, color: colores.texto, marginTop: 2 },
  lugar: { flexDirection: 'row', gap: 6, alignItems: 'center' },
  lugarTexto: { fontSize: 14, color: colores.textoSuave, flexShrink: 1 },
  foto: { width: '100%', height: 180, borderRadius: radio.md, backgroundColor: colores.superficie },
  estados: { flexDirection: 'row', gap: espacio.sm, marginTop: espacio.md },
  quien: { fontSize: 13, color: colores.textoSuave, marginTop: espacio.md },
  tomar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: espacio.sm,
    marginTop: espacio.sm,
    backgroundColor: colores.primario,
    borderRadius: radio.md,
    paddingVertical: espacio.sm + 2,
  },
  tomarTexto: { color: colores.blanco, fontSize: 15, fontWeight: '600' },
  estado: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: radio.sm,
    borderWidth: 1,
    borderColor: colores.linea,
  },
  estadoTexto: { fontSize: 13, fontWeight: '600', color: colores.textoSuave },
  mensajes: { padding: espacio.md, gap: 6, flexGrow: 1 },
  vacio: { fontSize: 14, color: colores.textoSuave, textAlign: 'center', marginTop: espacio.xl, paddingHorizontal: espacio.lg },
  error: { fontSize: 13, color: colores.rojo, textAlign: 'center', marginTop: espacio.sm },
  burbuja: { maxWidth: '80%', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 16 },
  mia: { alignSelf: 'flex-end', backgroundColor: colores.primario, borderBottomRightRadius: 4 },
  suya: { alignSelf: 'flex-start', backgroundColor: colores.superficie, borderBottomLeftRadius: 4 },
  nombre: { fontSize: 12, fontWeight: '700', color: colores.primario, marginBottom: 2 },
  texto: { fontSize: 15, color: colores.texto, lineHeight: 20 },
  hora: { fontSize: 11, color: colores.textoSuave, alignSelf: 'flex-end', marginTop: 2 },
  barra: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: espacio.sm,
    paddingHorizontal: espacio.md,
    paddingVertical: espacio.sm,
    borderTopWidth: 1,
    borderTopColor: colores.linea,
  },
  campo: {
    flex: 1,
    minHeight: 42,
    maxHeight: 120,
    backgroundColor: colores.superficie,
    borderRadius: 21,
    paddingHorizontal: espacio.md,
    paddingTop: 11,
    paddingBottom: 11,
    fontSize: 15,
    color: colores.texto,
  },
  enviar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colores.primario,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vivo: { flexDirection: 'row', alignItems: 'center', gap: 6, marginRight: espacio.sm },
  punto: { width: 8, height: 8, borderRadius: 4 },
  vivoTexto: { fontSize: 12, color: colores.textoSuave },
});
