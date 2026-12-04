import Ionicons from '@expo/vector-icons/Ionicons';
import * as Notifications from 'expo-notifications';
import { Redirect } from 'expo-router';
import { useEffect, useState } from 'react';
import { Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { urlAviso, urlEliminarCuenta } from '../servicios/api';
import { useSesion } from '../sesion';
import { colores, espacio, radio } from '../tema';

// Mi perfil, solo para consultar: los datos los cambia el comité (familias) o se editan desde
// la app de escritorio (administrador y cobrador).

function iniciales(nombre: string): string {
  const partes = nombre.trim().split(/\s+/).filter((p) => p.length > 0);
  return ((partes[0]?.[0] ?? '') + (partes[1]?.[0] ?? '')).toUpperCase() || '?';
}

function Fila({ icono, etiqueta, valor }: { icono: keyof typeof Ionicons.glyphMap; etiqueta: string; valor: string }) {
  return (
    <View style={estilos.fila}>
      <Ionicons name={icono} size={20} color={colores.primario} />
      <View style={{ flex: 1 }}>
        <Text style={estilos.etiqueta}>{etiqueta}</Text>
        <Text style={estilos.valor} selectable>
          {valor || '—'}
        </Text>
      </View>
    </View>
  );
}

export default function PantallaPerfil() {
  const { sesion, cuenta } = useSesion();
  const [notificaciones, setNotificaciones] = useState<boolean | null>(null);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    Notifications.getPermissionsAsync()
      .then((p) => setNotificaciones(p.granted))
      .catch(() => setNotificaciones(null));
  }, []);

  if (!sesion) return <Redirect href="/" />;

  const esFamilia = sesion.tipo === 'familia';
  const nombre = esFamilia ? sesion.familia.titular : sesion.usuario.nombre;
  const subtitulo = esFamilia
    ? sesion.familia.nombre
    : sesion.usuario.rol === 'administrador'
      ? 'Administrador'
      : 'Cobrador';

  return (
    <ScrollView style={estilos.fondo} contentContainerStyle={estilos.contenido}>
      <View style={estilos.cabeza}>
        <View style={estilos.avatar}>
          <Text style={estilos.avatarTexto}>{iniciales(nombre)}</Text>
        </View>
        <Text style={estilos.nombre}>{nombre}</Text>
        <View style={estilos.chip}>
          <Text style={estilos.chipTexto}>{subtitulo}</Text>
        </View>
      </View>

      <View style={estilos.tarjeta}>
        {esFamilia ? (
          <>
            <Fila icono="people-outline" etiqueta="Familia" valor={sesion.familia.nombre} />
            <Fila icono="person-outline" etiqueta="Titular" valor={sesion.familia.titular} />
            <Fila icono="mail-outline" etiqueta="Correo" valor={sesion.familia.correo} />
            <Fila icono="home-outline" etiqueta="Domicilio" valor={sesion.familia.direccion} />
            <Fila icono="water-outline" etiqueta="Comunidad" valor={sesion.familia.comunidad} />
            {cuenta?.referencia ? <Fila icono="barcode-outline" etiqueta="Referencia de pago" valor={cuenta.referencia} /> : null}
          </>
        ) : (
          <>
            <Fila icono="person-outline" etiqueta="Nombre" valor={sesion.usuario.nombre} />
            <Fila icono="mail-outline" etiqueta="Correo" valor={sesion.usuario.correo} />
            <Fila icono="briefcase-outline" etiqueta="Cargo" valor={subtitulo} />
            <Fila icono="water-outline" etiqueta="Comunidad" valor={sesion.usuario.comunidad} />
          </>
        )}
      </View>

      <View style={estilos.nota}>
        <Ionicons name="information-circle-outline" size={18} color={colores.textoSuave} />
        <Text style={estilos.notaTexto}>
          {esFamilia
            ? 'Si algún dato está mal, pídele a tu comité del agua que lo corrija.'
            : 'Tus datos se cambian desde la app de escritorio de SINAGUA.'}
        </Text>
      </View>

      {notificaciones !== null ? (
        <Pressable
          style={({ pressed }) => [estilos.tarjeta, estilos.filaBoton, pressed && { opacity: 0.7 }]}
          onPress={() => Linking.openSettings()}
          accessibilityRole="button"
        >
          <Ionicons name={notificaciones ? 'notifications' : 'notifications-off-outline'} size={20} color={notificaciones ? colores.verde : colores.rojo} />
          <View style={{ flex: 1 }}>
            <Text style={estilos.valor}>Notificaciones {notificaciones ? 'activadas' : 'desactivadas'}</Text>
            <Text style={estilos.etiqueta}>
              {notificaciones ? 'Te avisamos de mensajes nuevos aunque la app esté cerrada.' : 'Actívalas para enterarte de las respuestas del comité.'}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colores.textoSuave} />
        </Pressable>
      ) : null}

      <View style={estilos.enlaces}>
        <Pressable onPress={() => Linking.openURL(urlAviso(sesion.comunidadId))} hitSlop={8} accessibilityRole="link">
          <Text style={estilos.enlace}>Aviso de privacidad</Text>
        </Pressable>
        <Pressable onPress={() => Linking.openURL(urlEliminarCuenta())} hitSlop={8} accessibilityRole="link">
          <Text style={estilos.enlace}>Eliminar mi cuenta</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const estilos = StyleSheet.create({
  fondo: { flex: 1, backgroundColor: colores.fondo },
  contenido: { padding: espacio.lg, gap: espacio.md },
  cabeza: { alignItems: 'center', gap: espacio.sm, marginBottom: espacio.sm },
  avatar: { width: 84, height: 84, borderRadius: 42, backgroundColor: colores.primario, alignItems: 'center', justifyContent: 'center' },
  avatarTexto: { color: colores.blanco, fontSize: 30, fontWeight: '700' },
  nombre: { fontSize: 22, fontWeight: '700', color: colores.texto, textAlign: 'center' },
  chip: { backgroundColor: colores.primarioSuave, borderRadius: radio.sm, paddingHorizontal: espacio.sm + 2, paddingVertical: 4 },
  chipTexto: { color: colores.primario, fontWeight: '700', fontSize: 13 },
  tarjeta: { backgroundColor: colores.superficie, borderRadius: radio.lg, paddingHorizontal: espacio.md, paddingVertical: espacio.sm },
  fila: { flexDirection: 'row', alignItems: 'center', gap: espacio.md, paddingVertical: espacio.sm + 2 },
  filaBoton: { flexDirection: 'row', alignItems: 'center', gap: espacio.md, paddingVertical: espacio.md },
  etiqueta: { fontSize: 12, color: colores.textoSuave },
  valor: { fontSize: 16, color: colores.texto, fontWeight: '500' },
  nota: { flexDirection: 'row', gap: espacio.sm, alignItems: 'flex-start', paddingHorizontal: espacio.xs },
  notaTexto: { flex: 1, fontSize: 13, color: colores.textoSuave, lineHeight: 18 },
  enlaces: { alignItems: 'center', gap: espacio.md, marginTop: espacio.md },
  enlace: { color: colores.textoSuave, fontSize: 13, textDecorationLine: 'underline' },
});
