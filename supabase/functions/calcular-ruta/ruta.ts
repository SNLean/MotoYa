/**
 * Lo que la función `calcular-ruta` hace con los datos, sin nada de Deno, así se
 * prueba con Jest: valida lo que manda la app, arma el pedido a la Routes API de
 * Google y lee su respuesta. La app nunca ve la clave de Google.
 */

export type Punto = { latitude: number; longitude: number };

export type Tramos = { origen: Punto; intermedias: Punto[]; destino: Punto };

export type Ruta = { puntos: Punto[]; distanciaMetros: number; duracionSegundos: number };

/** 10 paradas como mucho en la app; saliendo de tu ubicación, quedan 9 en el medio. */
export const MAX_INTERMEDIAS = 9;

export const URL_DE_GOOGLE = 'https://routes.googleapis.com/directions/v2:computeRoutes';

/** Solo lo que se usa: Google cobra según los campos que se piden. */
export const CAMPOS_DE_GOOGLE =
  'routes.distanceMeters,routes.duration,routes.polyline.geoJsonLinestring';

function esPunto(valor: unknown): valor is Punto {
  if (typeof valor !== 'object' || valor === null) return false;
  const { latitude, longitude } = valor as Record<string, unknown>;
  return (
    typeof latitude === 'number' &&
    typeof longitude === 'number' &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    Math.abs(latitude) <= 90 &&
    Math.abs(longitude) <= 180
  );
}

const soloPunto = ({ latitude, longitude }: Punto): Punto => ({ latitude, longitude });

/** Valida el cuerpo que manda la app. `null` si no es un pedido de ruta válido. */
export function leerPedido(cuerpo: unknown): Tramos | null {
  if (typeof cuerpo !== 'object' || cuerpo === null) return null;
  const { origen, intermedias, destino } = cuerpo as Record<string, unknown>;
  if (!esPunto(origen) || !esPunto(destino)) return null;
  if (!Array.isArray(intermedias) || intermedias.length > MAX_INTERMEDIAS) return null;
  if (!intermedias.every(esPunto)) return null;
  // Se copian solo las coordenadas: nada más de lo que mandó la app llega a Google.
  return {
    origen: soloPunto(origen),
    intermedias: intermedias.map(soloPunto),
    destino: soloPunto(destino),
  };
}

const lugar = (p: Punto) => ({ location: { latLng: p } });

/** Cuerpo para `computeRoutes`: ruta para moto, en castellano y en kilómetros. */
export function pedidoParaGoogle(tramos: Tramos) {
  return {
    origin: lugar(tramos.origen),
    destination: lugar(tramos.destino),
    intermediates: tramos.intermedias.map(lugar),
    travelMode: 'TWO_WHEELER',
    polylineEncoding: 'GEO_JSON_LINESTRING',
    languageCode: 'es-419',
    regionCode: 'AR',
    units: 'METRIC',
  };
}

/** Lee la primera ruta de la respuesta de Google. `null` si no encontró ninguna. */
export function leerRespuestaDeGoogle(respuesta: unknown): Ruta | null {
  const rutas = (respuesta as { routes?: unknown } | null)?.routes;
  if (!Array.isArray(rutas) || rutas.length === 0) return null;
  const ruta = rutas[0] as {
    distanceMeters?: unknown;
    duration?: unknown;
    polyline?: { geoJsonLinestring?: { coordinates?: unknown } };
  };
  const coordenadas = ruta.polyline?.geoJsonLinestring?.coordinates;
  if (!Array.isArray(coordenadas)) return null;
  // GeoJSON va al revés: [longitud, latitud].
  const puntos = coordenadas
    .filter((c): c is [number, number] => Array.isArray(c) && c.length >= 2)
    .map(([longitude, latitude]) => ({ latitude, longitude }));
  if (puntos.length < 2) return null;
  // Google manda la duración como texto en segundos: "1234s".
  const segundos = typeof ruta.duration === 'string' ? Number.parseInt(ruta.duration, 10) : NaN;
  return {
    puntos,
    distanciaMetros: typeof ruta.distanceMeters === 'number' ? ruta.distanceMeters : 0,
    duracionSegundos: Number.isFinite(segundos) ? segundos : 0,
  };
}
