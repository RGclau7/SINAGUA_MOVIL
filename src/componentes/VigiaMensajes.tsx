import Ionicons from '@expo/vector-icons/Ionicons';
import { router, usePathname } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { textoTipo } from '../reportes';
import { obtenerBandeja, obtenerMisReportes } from '../servicios/api';
import { useSesion } from '../sesion';
import { colores, espacio, radio } from '../tema';
import type { Reporte } from '../tipos';

const CADA_MS = 15_000;
const VISIBLE_MS = 6_000;

type Aviso = { id: string; titulo: string; texto: string };

/**
 * Mientras la app está abierta, revisa cada 15 s si llegaron mensajes nuevos en cualquier reporte.
 * Si llegó alguno y la persona no está dentro de ese chat, muestra un aviso arriba que abre el
 * reporte al tocarlo. (Con la app cerrada no avisa: eso necesita notificaciones push.)
 */
export function VigiaMensajes() {
  const { sesion, setReportes } = useSesion();
  const ruta = usePathname();
  const insets = useSafeAreaInsets();
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const antes = useRef<Map<string, number> | null>(null);
  const rutaActual = useRef(ruta);
  rutaActual.current = ruta;

  const token = sesion && !sesion.avisoPendiente ? sesion.token : null;
  const esPersonal = sesion?.tipo === 'personal';

  useEffect(() => {
    antes.current = null;
    if (!token) return;
    let vivo = true;

    async function revisar() {
      let lista: Reporte[];
      try {
        lista = esPersonal ? (await obtenerBandeja(token!, 'pendientes')).reportes : await obtenerMisReportes(token!);
      } catch {
        return; // Sin conexión: se intenta en la siguiente vuelta.
      }
      if (!vivo) return;
      // La lista de la familia es una sola: se aprovecha para dejarla al día (contador de la pestaña).
      if (!esPersonal) setReportes(lista);

      const previo = antes.current;
      antes.current = new Map(lista.map((r) => [r.id, r.noLeidos]));
      if (!previo) return; // Primera vuelta: solo se toma la foto de cómo estaba.

      const nuevo = lista.find((r) => r.noLeidos > (previo.get(r.id) ?? 0) && rutaActual.current !== `/reporte/${r.id}`);
      if (!nuevo) return;
      const titulo = esPersonal ? `${nuevo.familia ?? 'Familia'} · ${textoTipo(nuevo.tipo)}` : textoTipo(nuevo.tipo);
      const texto =
        nuevo.ultimoMensaje?.texto ?? (esPersonal ? 'Reporte nuevo: ' + nuevo.descripcion : 'Tienes una respuesta nueva');
      setAviso({ id: nuevo.id, titulo, texto });
    }

    revisar();
    const reloj = setInterval(revisar, CADA_MS);
    return () => {
      vivo = false;
      clearInterval(reloj);
    };
  }, [token, esPersonal, setReportes]);

  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(null), VISIBLE_MS);
    return () => clearTimeout(t);
  }, [aviso]);

  if (!aviso) return null;
  return (
    <View pointerEvents="box-none" style={[estilos.capa, { top: insets.top + espacio.sm }]}>
      <Pressable
        style={({ pressed }) => [estilos.aviso, pressed && { opacity: 0.85 }]}
        onPress={() => {
          const id = aviso.id;
          setAviso(null);
          router.push(`/reporte/${id}`);
        }}
        accessibilityRole="button"
        accessibilityLabel={`Mensaje nuevo: ${aviso.titulo}`}
      >
        <View style={estilos.icono}>
          <Ionicons name="chatbubble-ellipses" size={18} color={colores.blanco} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={estilos.titulo} numberOfLines={1}>
            {aviso.titulo}
          </Text>
          <Text style={estilos.texto} numberOfLines={2}>
            {aviso.texto}
          </Text>
        </View>
        <Pressable onPress={() => setAviso(null)} hitSlop={10} accessibilityLabel="Cerrar aviso">
          <Ionicons name="close" size={18} color={colores.textoSuave} />
        </Pressable>
      </Pressable>
    </View>
  );
}

const estilos = StyleSheet.create({
  capa: { position: 'absolute', left: espacio.md, right: espacio.md, zIndex: 1000, elevation: 20 },
  aviso: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacio.md,
    backgroundColor: colores.fondo,
    borderRadius: radio.md,
    padding: espacio.md,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
    borderWidth: 1,
    borderColor: colores.linea,
  },
  icono: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colores.primario,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titulo: { fontSize: 14, fontWeight: '700', color: colores.texto },
  texto: { fontSize: 13, color: colores.textoSuave, marginTop: 2 },
});
