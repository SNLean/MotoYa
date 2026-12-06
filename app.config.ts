import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * Configuración de Expo: toma `app.json` y le suma lo que sale de variables de
 * entorno, porque `app.json` no las puede leer. Hoy son las claves de Google Maps
 * del teléfono, que quedan adentro de la app al armar el development build
 * (ver docs/mapa-y-ubicacion.md). En Expo Go no se usan.
 */
export default ({ config }: ConfigContext): ExpoConfig => {
  const claveIos = process.env.GOOGLE_MAPS_IOS_API_KEY ?? '';
  const claveAndroid = process.env.GOOGLE_MAPS_ANDROID_API_KEY ?? '';

  // En EAS, un build sin la clave de su plataforma abriría el mapa en blanco
  // (o se cerraría en Android): mejor que falle al armarse y diga por qué.
  const plataforma = process.env.EAS_BUILD_PLATFORM;
  if (process.env.EAS_BUILD && plataforma === 'ios' && !claveIos) {
    throw new Error(
      'Falta GOOGLE_MAPS_IOS_API_KEY en las variables de EAS (docs/mapa-y-ubicacion.md).',
    );
  }
  if (process.env.EAS_BUILD && plataforma === 'android' && !claveAndroid) {
    throw new Error(
      'Falta GOOGLE_MAPS_ANDROID_API_KEY en las variables de EAS (docs/mapa-y-ubicacion.md).',
    );
  }

  return {
    ...config,
    name: config.name ?? 'MotoYa',
    slug: config.slug ?? 'motoya',
    plugins: [
      ...(config.plugins ?? []),
      [
        'react-native-maps',
        { iosGoogleMapsApiKey: claveIos, androidGoogleMapsApiKey: claveAndroid },
      ],
    ],
  };
};
