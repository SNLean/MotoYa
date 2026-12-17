import type { Coordenada } from '@/lib/paradas';

export const RADIO_CALLE = 150;

/** Proyección en metros locales, limitada a los extremos de cada segmento GeoJSON. */
export function calleCercana(gps: Coordenada, lineas: Iterable<number[][]>): Coordenada | null {
  const norte = 111320;
  const este = norte * Math.cos((gps.latitude * Math.PI) / 180);
  let mejor = RADIO_CALLE ** 2;
  let punto: Coordenada | null = null;
  for (const linea of lineas) {
    for (let i = 1; i < linea.length; i++) {
      const [lon, lat] = linea[i - 1];
      const x = (lon - gps.longitude) * este;
      const y = (lat - gps.latitude) * norte;
      const dx = (linea[i][0] - lon) * este;
      const dy = (linea[i][1] - lat) * norte;
      const largo2 = dx * dx + dy * dy;
      if (!largo2) continue;
      const t = Math.min(1, Math.max(0, -(x * dx + y * dy) / largo2));
      const distancia2 = (x + t * dx) ** 2 + (y + t * dy) ** 2;
      if (distancia2 <= mejor) {
        mejor = distancia2;
        punto = {
          latitude: lat + t * (linea[i][1] - lat),
          longitude: lon + t * (linea[i][0] - lon),
        };
      }
    }
  }
  return punto;
}
