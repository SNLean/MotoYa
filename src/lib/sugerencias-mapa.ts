import type { Coordenada } from '@/lib/paradas';

export type Lugar = { nombre: string; zona: string; coordenada: Coordenada; metros?: number };

// Photon recibe solo la zona. La distancia en línea recta se calcula en el dispositivo.
export function zonaDeBusqueda(ubicacion: Coordenada | null) {
  return ubicacion
    ? `&lat=${ubicacion.latitude.toFixed(1)}&lon=${ubicacion.longitude.toFixed(1)}`
    : '';
}

function distancia(a: Coordenada, b: Coordenada) {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((b.latitude - a.latitude) * rad) / 2) ** 2 +
    Math.cos(a.latitude * rad) *
      Math.cos(b.latitude * rad) *
      Math.sin(((b.longitude - a.longitude) * rad) / 2) ** 2;
  return 12742000 * Math.asin(Math.sqrt(Math.min(1, h)));
}

export async function sugerirLugares(
  texto: string,
  signal: AbortSignal,
  ubicacion: Coordenada | null = null,
): Promise<Lugar[]> {
  const consulta = texto.trim();
  if (consulta.length < 3) return [];
  const zona = /,\s*\S/.test(consulta) ? '' : zonaDeBusqueda(ubicacion);
  const respuesta = await fetch(
    `https://motosargentina.com/direcciones?q=${encodeURIComponent(consulta)}${zona}`,
    { signal, credentials: 'omit' },
  );
  if (!respuesta.ok) throw new Error('Buscador no disponible');
  return lugaresDePhoton(await respuesta.json(), consulta, ubicacion);
}

/** GeoJSON ordena longitud antes que latitud. Evitar duplicados de calle por tramo. */
export function lugaresDePhoton(
  datos: unknown,
  consulta = '',
  ubicacion: Coordenada | null = null,
): Lugar[] {
  if (
    !datos ||
    typeof datos !== 'object' ||
    !('features' in datos) ||
    !Array.isArray(datos.features)
  )
    throw new Error('Respuesta del buscador inválida');
  const lugares = new Map<string, Lugar>();
  for (const fila of datos.features) {
    const punto = fila?.geometry?.coordinates;
    const p = fila?.properties;
    if (
      !p ||
      !Array.isArray(punto) ||
      typeof p.countrycode !== 'string' ||
      p.countrycode.toUpperCase() !== 'AR'
    )
      continue;
    const [longitude, latitude] = punto;
    if (
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      Math.abs(latitude) > 90 ||
      Math.abs(longitude) > 180
    )
      continue;
    const calle = [p.street, p.housenumber].filter(Boolean).join(' ');
    const nombre = p.name || calle;
    if (typeof nombre !== 'string' || !nombre.trim()) continue;
    const partes = [calle, p.district, p.city, p.county, p.state].filter(
      (parte) => typeof parte === 'string' && parte && parte !== nombre,
    );
    const zona = [...new Set(partes)].join(', ');
    const clave = `${nombre}, ${zona}`;
    const coordenada = { latitude, longitude };
    const metros = ubicacion ? distancia(ubicacion, coordenada) : undefined;
    const anterior = lugares.get(clave);
    if (!anterior || (metros !== undefined && metros < (anterior.metros ?? Infinity)))
      lugares.set(clave, { nombre, zona, coordenada, metros });
  }
  const lista = [...lugares.values()];
  if (ubicacion && !/,\s*\S/.test(consulta))
    lista.sort((a, b) => (a.metros ?? Infinity) - (b.metros ?? Infinity));
  // Photon puede invertir calle y localidad cuando ambas son nombres de ciudades.
  const normalizar = (texto: string) => texto.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
  const direccion = normalizar(consulta).match(/^(.+\s+\d+)\s*,/u)?.[1];
  if (direccion) {
    const coincide = (lugar: Lugar) =>
      [lugar.nombre, lugar.zona.split(',')[0]].some((texto) =>
        ` ${normalizar(texto)}`.endsWith(` ${direccion}`),
      );
    lista.sort((a, b) => Number(coincide(b)) - Number(coincide(a)));
  }
  return lista;
}
