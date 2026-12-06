import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * Configuración de Expo: toma `app.json` y le suma lo que sale de variables de
 * entorno, porque `app.json` no las puede leer. Hoy son las claves de Google Maps
 * del teléfono, que quedan adentro de la app al armar la app de prueba propia
 * (ver docs/mapa-y-ubicacion.md). En Expo Go no se usan.
 */
export default ({ config }: ConfigContext): ExpoConfig => {
  const claveIos = process.env.GOOGLE_MAPS_IOS_API_KEY ?? '';
  const claveAndroid = process.env.GOOGLE_MAPS_ANDROID_API_KEY ?? '';

  // En Android el mapa siempre es de Google, y sin clave la pestaña se cerraría:
  // mejor que el build de EAS falle al armarse y diga por qué. En iOS no hace
  // falta: sin clave, el mapa es el de Apple (`mapaDeGoogleEnIos`).
  if (process.env.EAS_BUILD && process.env.EAS_BUILD_PLATFORM === 'android' && !claveAndroid) {
    throw new Error(
      'Falta GOOGLE_MAPS_ANDROID_API_KEY en las variables de EAS (docs/mapa-y-ubicacion.md).',
    );
  }

  return {
    ...config,
    name: config.name ?? 'MotoYa',
    slug: config.slug ?? 'motoya',
    // Lo lee `src/components/mapa/mapa-de-paradas.tsx` para elegir Google o Apple.
    extra: { ...config.extra, mapaDeGoogleEnIos: claveIos !== '' },
    plugins: [
      ...(config.plugins ?? []),
      [
        'react-native-maps',
        { iosGoogleMapsApiKey: claveIos, androidGoogleMapsApiKey: claveAndroid },
      ],
    ],
  };
};
