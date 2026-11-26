import * as SecureStore from 'expo-secure-store';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { retomarSesion, salir as salirServidor, type Sesion } from './servicios/api';
import type { Cuenta, Reporte } from './tipos';

const CLAVE_TOKEN = 'sinagua.token';

type ContextoSesion = {
  cargando: boolean;
  sesion: Sesion | null;
  iniciar: (s: Sesion) => Promise<void>;
  salir: () => Promise<void>;
  // Tras aceptar el aviso de privacidad.
  avisoAceptado: () => void;
  // Estado de cuenta de la familia (lo usan Inicio y la ficha de pago).
  cuenta: Cuenta | null;
  setCuenta: (c: Cuenta | null) => void;
  // Reportes en pantalla: los de la familia o la bandeja del personal.
  reportes: Reporte[];
  setReportes: (r: Reporte[]) => void;
  ponerReporte: (r: Reporte) => void;
  // Cambia solo algunos datos de un reporte, sobre la versión más reciente (no sobre una copia vieja).
  cambiarReporte: (id: string, cambios: Partial<Reporte>) => void;
};

const Contexto = createContext<ContextoSesion | null>(null);

export function ProveedorSesion({ children }: { children: ReactNode }) {
  const [cargando, setCargando] = useState(true);
  const [sesion, setSesion] = useState<Sesion | null>(null);
  const [cuenta, setCuenta] = useState<Cuenta | null>(null);
  const [reportes, setReportes] = useState<Reporte[]>([]);

  // Al abrir la app, si ya había entrado antes, no se le vuelve a pedir el PIN.
  useEffect(() => {
    (async () => {
      try {
        const token = await SecureStore.getItemAsync(CLAVE_TOKEN);
        if (token) {
          const s = await retomarSesion(token);
          if (s) setSesion(s);
          else await SecureStore.deleteItemAsync(CLAVE_TOKEN);
        }
      } catch {
        // Sin conexión: se muestra la pantalla de entrar.
      } finally {
        setCargando(false);
      }
    })();
  }, []);

  async function iniciar(s: Sesion) {
    await SecureStore.setItemAsync(CLAVE_TOKEN, s.token).catch(() => undefined);
    setSesion(s);
  }

  async function salir() {
    const token = sesion?.token;
    setSesion(null);
    setCuenta(null);
    setReportes([]);
    await SecureStore.deleteItemAsync(CLAVE_TOKEN).catch(() => undefined);
    if (token) await salirServidor(token);
  }

  function avisoAceptado() {
    setSesion((s) => (s ? { ...s, avisoPendiente: false } : s));
  }

  // Agrega un reporte nuevo o reemplaza el que cambió.
  function ponerReporte(r: Reporte) {
    setReportes((prev) => (prev.some((x) => x.id === r.id) ? prev.map((x) => (x.id === r.id ? r : x)) : [r, ...prev]));
  }

  function cambiarReporte(id: string, cambios: Partial<Reporte>) {
    setReportes((prev) => prev.map((x) => (x.id === id ? { ...x, ...cambios } : x)));
  }

  return (
    <Contexto.Provider value={{ cargando, sesion, iniciar, salir, avisoAceptado, cuenta, setCuenta, reportes, setReportes, ponerReporte, cambiarReporte }}>
      {children}
    </Contexto.Provider>
  );
}

export function useSesion() {
  const ctx = useContext(Contexto);
  if (!ctx) throw new Error('useSesion debe usarse dentro de ProveedorSesion');
  return ctx;
}

// Atajos para las pantallas que solo usa una familia o solo el personal.
export function useFamilia() {
  const ctx = useSesion();
  return ctx.sesion?.tipo === 'familia' ? { ...ctx, sesion: ctx.sesion, familia: ctx.sesion.familia } : null;
}

export function usePersonal() {
  const ctx = useSesion();
  return ctx.sesion?.tipo === 'personal' ? { ...ctx, sesion: ctx.sesion, usuario: ctx.sesion.usuario } : null;
}
