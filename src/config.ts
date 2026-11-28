import Constants from 'expo-constants';

// Configuración de la app móvil.
//
// API_URL: dirección del servidor de SINAGUA. Si la dejas vacía, la app usa la misma
// computadora donde corre `npx expo start` (con el puerto del servidor), así funciona
// en la misma red Wi-Fi sin escribir la IP a mano.
// Si el servidor está en internet (o usas un túnel), escribe aquí su dirección, por ejemplo:
//   'https://sinagua.midominio.mx/api/v1'
const API_URL_MANUAL = 'https://sinagua.onrender.com/api/v1'; // servidor en la nube; déjalo en '' para usar el de tu computadora

// Puerto del servidor (docker compose del backend: APP_PORT, 8081 por defecto).
const PUERTO_SERVIDOR = 8081;

function apiUrlAutomatica(): string {
  const host = Constants.expoConfig?.hostUri?.split(':')[0];
  return host ? `http://${host}:${PUERTO_SERVIDOR}/api/v1` : `http://localhost:${PUERTO_SERVIDOR}/api/v1`;
}

export const CONFIG = {
  API_URL: API_URL_MANUAL || apiUrlAutomatica(),

  // Cantidad de números del PIN (familias y personal).
  LONGITUD_PIN: 6,
};
