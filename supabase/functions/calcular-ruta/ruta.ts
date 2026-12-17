/**
 * Lo que la función `calcular-ruta` hace con los datos, sin nada de Deno, así se
 * prueba con Jest: valida lo que manda la app, elige quién calcula la ruta
 * (Stadia Maps o el Valhalla propio de MotoYa, con el interruptor de la decisión
 * docs/decisiones/0019), arma el pedido de ruta en moto para Valhalla, lee su
 * respuesta y le suma el precio sugerido. La app nunca ve las claves
 * (decisión docs/decisiones/0016).
 */
import { cotizar } from './cotizacion.ts';

export type Punto = { latitude: number; longitude: number };

export type Tramos = { origen: Punto; intermedias: Punto[]; destino: Punto };

type Maniobra = { indice: number; tipo: number; calle: string; instruccion: string };
export type Ruta = {
  puntos: Punto[];
  distanciaMetros: number;
  duracionSegundos: number;
  maniobras?: Maniobra[];
};

/** 10 paradas como mucho en la app; saliendo de tu ubicación, quedan 9 en el medio. */
export const MAX_INTERMEDIAS = 9;

/** Servidores de Stadia en Europa: las paradas no salen de la Unión Europea. */
export const URL_DE_STADIA = 'https://api-eu.stadiamaps.com/route/v1';

/** Quién calcula la ruta. Los dos son Valhalla, con datos de OpenStreetMap. */
export type NombreDeProveedor = 'stadia' | 'propio';

export type Proveedor = {
  nombre: NombreDeProveedor;
  url: string;
  encabezados: Record<string, string>;
};

export function proveedorStadia(clave: string): Proveedor {
  return {
    nombre: 'stadia',
    url: URL_DE_STADIA,
    encabezados: { Authorization: `Stadia-Auth ${clave}` },
  };
}

/**
 * El Valhalla propio, detrás de Caddy (`infra/valhalla/`): solo por HTTPS y con
 * el token que pide Caddy, así nadie más que esta función lo usa. `null` si
 * falta la dirección, si no es HTTPS o si falta el token.
 */
export function proveedorPropio(url?: string, token?: string): Proveedor | null {
  const base = url?.trim().replace(/\/+$/, '');
  const secreto = token?.trim();
  if (!base || !/^https:\/\/[^/]/.test(base) || !secreto) return null;
  return {
    nombre: 'propio',
    url: `${base}/route`,
    encabezados: { Authorization: `Bearer ${secreto}` },
  };
}

/** Lee un secreto de la función (`Deno.env.get` en Supabase). */
export type Secretos = (nombre: string) => string | undefined;

/**
 * El interruptor de la migración es el secreto `PROVEEDOR_DE_RUTAS`:
 *
 * - sin él, o con `stadia`: todo va a Stadia, como siempre;
 * - con `propio`: primero el Valhalla propio y, si falla, Stadia de respaldo
 *   (si está su clave).
 *
 * `malConfigurado` avisa que el interruptor pide algo que falta o que no existe:
 * en ese caso se sigue con Stadia, para no romper la ruta.
 */
export function proveedoresDeRuta(secreto: Secretos): {
  proveedores: Proveedor[];
  malConfigurado: boolean;
} {
  const clave = secreto('STADIA_MAPS_API_KEY')?.trim();
  const stadia = clave ? [proveedorStadia(clave)] : [];
  const eleccion = secreto('PROVEEDOR_DE_RUTAS')?.trim().toLowerCase() || 'stadia';
  if (eleccion === 'stadia') return { proveedores: stadia, malConfigurado: false };
  const propio =
    eleccion === 'propio'
      ? proveedorPropio(secreto('VALHALLA_URL'), secreto('VALHALLA_TOKEN'))
      : null;
  if (!propio) return { proveedores: stadia, malConfigurado: true };
  return { proveedores: [propio, ...stadia], malConfigurado: false };
}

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
  // Se copian solo las coordenadas: nada más de lo que mandó la app llega al proveedor.
  return {
    origen: soloPunto(origen),
    intermedias: intermedias.map(soloPunto),
    destino: soloPunto(destino),
  };
}

/** Valhalla devuelve cada maniobra con su posición en la línea de la ruta. */
export function pedidoParaValhalla(tramos: Tramos) {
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
    directions_type: 'instructions',
    language: 'es-ES',
  };
}

/**
 * Lo que se espera a cada proveedor: después se pasa al siguiente o, si no hay
 * otro, la app dice que no se pudo trazar y ofrece probar de nuevo.
 */
export const TIEMPO_LIMITE_MS = 10_000;

/** Lo que contestó un proveedor, ya leído. */
export type RespuestaDeProveedor = { ok: boolean; estado: number; cuerpo: unknown };

/**
 * Pide la ruta a un proveedor y lee la respuesta. `null` si no hay conexión o
 * si no termina de contestar a tiempo. Recibe `buscar` (el `fetch` de siempre)
 * para que las pruebas no salgan a la red.
 */
export async function pedirAlProveedor(
  proveedor: Proveedor,
  tramos: Tramos,
  buscar: typeof fetch = fetch,
): Promise<RespuestaDeProveedor | null> {
  const corte = new AbortController();
  const espera = setTimeout(() => corte.abort(), TIEMPO_LIMITE_MS);
  try {
    const respuesta = await buscar(proveedor.url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...proveedor.encabezados },
      body: JSON.stringify(pedidoParaValhalla(tramos)),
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
export function leerRespuestaDeValhalla(respuesta: unknown): Ruta | null {
  const viaje = (respuesta as { trip?: unknown } | null)?.trip as
    { legs?: unknown; summary?: { length?: unknown; time?: unknown } } | undefined;
  if (!viaje || !Array.isArray(viaje.legs)) return null;
  const puntos: Punto[] = [];
  const maniobras: Maniobra[] = [];
  for (const tramo of viaje.legs as { shape?: unknown; maneuvers?: unknown }[]) {
    if (typeof tramo?.shape !== 'string') return null;
    const indices: number[] = [];
    for (const p of decodificarLinea(tramo.shape)) {
      // Cada tramo empieza donde terminó el anterior: el punto de unión va una sola vez.
      if (puntos.length === 0 || !mismoPunto(puntos[puntos.length - 1], p)) puntos.push(p);
      indices.push(puntos.length - 1);
    }
    if (!Array.isArray(tramo.maneuvers)) continue;
    for (const m of tramo.maneuvers) {
      if (!Number.isInteger(m?.begin_shape_index) || !Number.isInteger(m.type) || m.type < 4)
        continue;
      const indice = indices[m.begin_shape_index];
      if (indice === undefined || typeof m.instruction !== 'string') continue;
      const calles = [m.begin_street_names, m.street_names].filter(Array.isArray).flat();
      const calle = calles.find((s) => typeof s === 'string' && s.trim()) ?? '';
      maniobras.push({ indice, tipo: m.type, calle, instruccion: m.instruction });
    }
  }
  if (puntos.length < 2) return null;
  const { length, time } = viaje.summary ?? {};
  return {
    puntos,
    ...(maniobras.length && { maniobras }),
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

/** Un pedido a un proveedor, para los registros: quién, qué contestó y cuánto tardó. */
export type Intento = { proveedor: NombreDeProveedor; estado: number | null; ms: number };

export type Resultado =
  | { tipo: 'ruta'; ruta: Ruta; proveedor: NombreDeProveedor; intentos: Intento[] }
  | { tipo: 'sin-ruta' | 'falla'; intentos: Intento[] };

/**
 * Pide la ruta a cada proveedor, en orden, hasta que uno la da. Si uno dice que
 * no hay camino, no se pregunta al siguiente: los dos usan los mismos datos, y
 * así las coordenadas no pasan por otro servidor sin necesidad.
 */
export async function calcularRuta(
  proveedores: Proveedor[],
  tramos: Tramos,
  buscar: typeof fetch = fetch,
  ahora: () => number = Date.now,
): Promise<Resultado> {
  const intentos: Intento[] = [];
  for (const proveedor of proveedores) {
    const inicio = ahora();
    const respuesta = await pedirAlProveedor(proveedor, tramos, buscar);
    intentos.push({
      proveedor: proveedor.nombre,
      estado: respuesta?.estado ?? null,
      ms: Math.round(ahora() - inicio),
    });
    if (respuesta?.ok) {
      const ruta = leerRespuestaDeValhalla(respuesta.cuerpo);
      if (!ruta) return { tipo: 'sin-ruta', intentos };
      return { tipo: 'ruta', ruta, proveedor: proveedor.nombre, intentos };
    }
    if (esSinCamino(respuesta?.cuerpo)) return { tipo: 'sin-ruta', intentos };
  }
  return { tipo: 'falla', intentos };
}

/** Lo que recibe la app con una ruta: quién la calculó y el precio sugerido de un viaje así. */
export type RutaParaLaApp = Ruta & { proveedor: NombreDeProveedor; precioSugerido: number };

/** El estado y el cuerpo que la función le devuelve a la app. */
export function respuestaParaLaApp(resultado: Resultado): {
  estado: number;
  cuerpo: RutaParaLaApp | { error: string };
} {
  if (resultado.tipo !== 'ruta') {
    return resultado.tipo === 'sin-ruta'
      ? { estado: 404, cuerpo: { error: 'sin-ruta' } }
      : { estado: 502, cuerpo: { error: 'proveedor' } };
  }
  const { ruta, proveedor } = resultado;
  const precioSugerido = cotizar(ruta.distanciaMetros, ruta.duracionSegundos);
  return { estado: 200, cuerpo: { ...ruta, proveedor, precioSugerido } };
}

/**
 * Una línea por pedido para los registros de la función: el resultado y, por
 * cada proveedor, su estado y cuánto tardó. Nunca las coordenadas: sirve para
 * medir los tiempos y ver cuándo se usó el respaldo.
 */
export function lineaDeRegistro(resultado: Resultado): string {
  const intentos = resultado.intentos
    .map(({ proveedor, estado, ms }) => `${proveedor} ${estado ?? 'sin respuesta'} en ${ms} ms`)
    .join('; ');
  return `calcular-ruta: ${resultado.tipo} (${intentos})`;
}
