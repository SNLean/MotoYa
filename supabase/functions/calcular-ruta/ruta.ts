/**
 * Lo que la función `calcular-ruta` hace con los datos, sin nada de Deno, así se
 * prueba con Jest: valida lo que manda la app, arma el pedido de ruta en moto a
 * Stadia Maps (Valhalla, con datos de OpenStreetMap) y lee su respuesta. La app
 * nunca ve la clave de Stadia (decisión docs/decisiones/0016).
 */

export type Punto = { latitude: number; longitude: number };

export type Tramos = { origen: Punto; intermedias: Punto[]; destino: Punto };

export type Ruta = { puntos: Punto[]; distanciaMetros: number; duracionSegundos: number };

/** 10 paradas como mucho en la app; saliendo de tu ubicación, quedan 9 en el medio. */
export const MAX_INTERMEDIAS = 9;

/** Servidores de Stadia en Europa: las paradas no salen de la Unión Europea. */
export const URL_DE_STADIA = 'https://api-eu.stadiamaps.com/route/v1';

/**
 * Códigos de error de Valhalla que quieren decir «no hay camino», no que el
 * pedido esté mal: 154, demasiado lejos; 170, zonas sin conexión entre sí; 171,
 * ninguna calle cerca de un punto; 441, un punto al que no se llega; 442, ningún
 * camino.
 */
const SIN_CAMINO = [154, 170, 171, 441, 442];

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
  // Se copian solo las coordenadas: nada más de lo que mandó la app llega a Stadia.
  return {
    origen: soloPunto(origen),
    intermedias: intermedias.map(soloPunto),
    destino: soloPunto(destino),
  };
}

/** Cuerpo para Valhalla: ruta para moto, en kilómetros y sin indicaciones de giro. */
export function pedidoParaStadia(tramos: Tramos) {
  const puntos = [tramos.origen, ...tramos.intermedias, tramos.destino];
  return {
    // `break`: cada parada es una parada de verdad, no un punto de paso.
    locations: puntos.map(({ latitude, longitude }) => ({
      lat: latitude,
      lon: longitude,
      type: 'break',
    })),
    costing: 'motorcycle',
    units: 'kilometers',
    directions_type: 'none',
  };
}

/** Lo que se espera a Stadia: después, la app dice que no se pudo trazar y ofrece probar de nuevo. */
export const TIEMPO_LIMITE_MS = 10_000;

/** Lo que contestó Stadia, ya leído. */
export type RespuestaDeStadia = { ok: boolean; estado: number; cuerpo: unknown };

/**
 * Pide la ruta a Stadia y lee la respuesta. `null` si no hay conexión o si no
 * termina de contestar a tiempo. Recibe `buscar` (el `fetch` de siempre) para
 * que las pruebas no salgan a la red.
 */
export async function pedirAStadia(
  tramos: Tramos,
  clave: string,
  buscar: typeof fetch = fetch,
): Promise<RespuestaDeStadia | null> {
  const corte = new AbortController();
  const espera = setTimeout(() => corte.abort(), TIEMPO_LIMITE_MS);
  try {
    const respuesta = await buscar(URL_DE_STADIA, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Stadia-Auth ${clave}` },
      body: JSON.stringify(pedidoParaStadia(tramos)),
      signal: corte.signal,
    });
    // Un cuerpo que no es JSON queda en `null`; uno que no termina de llegar corta el pedido.
    const cuerpo: unknown = await respuesta.json().catch((error: unknown) => {
      if (corte.signal.aborted) throw error;
      return null;
    });
    return { ok: respuesta.ok, estado: respuesta.status, cuerpo };
  } catch {
    return null;
  } finally {
    clearTimeout(espera);
  }
}

/** Polilínea codificada (el formato de Google, que usa Valhalla) a puntos, con 6 decimales. */
export function decodificarLinea(codificada: string, precision = 6): Punto[] {
  const divisor = 10 ** precision;
  const puntos: Punto[] = [];
  let indice = 0;
  let latitud = 0;
  let longitud = 0;
  const leerValor = () => {
    let resultado = 0;
    let corrimiento = 0;
    let byte: number;
    do {
      byte = codificada.charCodeAt(indice++) - 63;
      resultado |= (byte & 0x1f) << corrimiento;
      corrimiento += 5;
    } while (byte >= 0x20 && indice < codificada.length);
    return resultado & 1 ? ~(resultado >> 1) : resultado >> 1;
  };
  while (indice < codificada.length) {
    latitud += leerValor();
    longitud += leerValor();
    puntos.push({ latitude: latitud / divisor, longitude: longitud / divisor });
  }
  return puntos;
}

const mismoPunto = (a: Punto, b: Punto) => a.latitude === b.latitude && a.longitude === b.longitude;

/**
 * Lee el viaje de la respuesta de Valhalla: un tramo (`leg`) por cada par de
 * paradas, que se juntan en una sola línea. `null` si no hay camino.
 */
export function leerRespuestaDeStadia(respuesta: unknown): Ruta | null {
  const viaje = (respuesta as { trip?: unknown } | null)?.trip as
    { legs?: unknown; summary?: { length?: unknown; time?: unknown } } | undefined;
  if (!viaje || !Array.isArray(viaje.legs)) return null;
  const puntos: Punto[] = [];
  for (const tramo of viaje.legs as { shape?: unknown }[]) {
    if (typeof tramo?.shape !== 'string') return null;
    for (const p of decodificarLinea(tramo.shape)) {
      // Cada tramo empieza donde terminó el anterior: el punto de unión va una sola vez.
      if (puntos.length === 0 || !mismoPunto(puntos[puntos.length - 1], p)) puntos.push(p);
    }
  }
  if (puntos.length < 2) return null;
  const { length, time } = viaje.summary ?? {};
  return {
    puntos,
    // Valhalla da la distancia en kilómetros (`units`) y el tiempo en segundos.
    distanciaMetros: typeof length === 'number' ? Math.round(length * 1000) : 0,
    duracionSegundos: typeof time === 'number' ? Math.round(time) : 0,
  };
}

/** Si la respuesta de error de Valhalla dice que no hay camino entre las paradas. */
export function esSinCamino(respuesta: unknown): boolean {
  if (typeof respuesta !== 'object' || respuesta === null) return false;
  const codigo = (respuesta as { error_code?: unknown }).error_code;
  return typeof codigo === 'number' && SIN_CAMINO.includes(codigo);
}
