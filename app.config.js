// Configuración de Expo: toma todo de app.json y solo agrega el archivo de Firebase
// (google-services.json) cuando ya existe. Firebase es lo que entrega las notificaciones en
// Android; sin ese archivo la app compila igual, pero sin notificaciones con la app cerrada.
const fs = require('fs');
const path = require('path');

module.exports = ({ config }) => {
  const firebase = path.join(__dirname, 'google-services.json');
  if (!fs.existsSync(firebase)) return config;
  return { ...config, android: { ...config.android, googleServicesFile: './google-services.json' } };
};
