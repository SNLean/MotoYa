import { VectorTile } from '@mapbox/vector-tile';
import Pbf from 'pbf';
import { calleCercana, RADIO_CALLE } from '@/lib/calle-cercana';
import { CALLES, CALLES_CON_SENTIDO } from '@/lib/estilo-del-mapa';
import type { Coordenada } from '@/lib/paradas';

// Usar el máximo detalle aunque la cámara esté lejos o mirando otro barrio.
export async function calleDelAviso(gps: Coordenada, signal: AbortSignal) {
  const respuesta = await fetch(CALLES, { signal });
  if (!respuesta.ok) throw new Error('Mapa no disponible');
  const { tiles, maxzoom: z } = await respuesta.json();
  const plantilla: string = tiles[0];
  if (
    !Number.isInteger(z) ||
    z < 14 ||
    z > 16 ||
    !plantilla.startsWith('https://tiles.openfreemap.org/')
  )
    throw new Error('Fuente de calles inválida');
  const n = 2 ** z;
  const lat = (gps.latitude * Math.PI) / 180;
  const x = (n * (gps.longitude + 180)) / 360;
  const y = (n * (1 - Math.asinh(Math.tan(lat)) / Math.PI)) / 2;
  const margen = (RADIO_CALLE * n) / (40075017 * Math.cos(lat));
  if (!Number.isFinite(margen) || margen > 1) return null;
  async function calles(col: number, fila: number) {
    const url = plantilla
      .replace('{z}', String(z))
      .replace('{x}', String(col))
      .replace('{y}', String(fila));
    const r = await fetch(url, { signal });
    if (r.status === 204) return [];
    if (!r.ok) throw new Error('No se pudieron consultar las calles');
    const tile = new VectorTile(new Pbf(new Uint8Array(await r.arrayBuffer())));
    const vias = tile.layers.transportation;
    const lineas: number[][][] = [];
    for (let i = 0; i < (vias?.length ?? 0); i++) {
      const via = vias.feature(i);
      const p = via.properties;
      if (
        via.type !== 2 ||
        !CALLES_CON_SENTIDO.includes(String(p.class)) ||
        p.access === 'private' ||
        p.access === 'no' ||
        p.service === 'driveway' ||
        p.service === 'parking_aisle'
      )
        continue;
      const g = via.toGeoJSON(col, fila, z).geometry;
      if (g.type === 'LineString') lineas.push(g.coordinates);
      if (g.type === 'MultiLineString') lineas.push(...g.coordinates);
    }
    return lineas;
  }
  // También mirar las teselas vecinas cuando el GPS cae cerca de un borde.
  const consultas = [];
  for (let col = Math.floor(x - margen); col <= Math.floor(x + margen); col++)
    for (let fila = Math.floor(y - margen); fila <= Math.floor(y + margen); fila++)
      consultas.push(calles(col, fila));
  return calleCercana(gps, (await Promise.all(consultas)).flat());
}
