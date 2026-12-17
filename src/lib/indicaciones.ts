import type { Coordenada } from '@/lib/paradas';
import type { Ruta } from '@/lib/ruta';
import type { AlertaVial } from '@/lib/alertas-viales';
import type { Feature } from 'geojson';

// Proyectar sobre el trazado: la distancia en línea recta recorta las curvas.
export function proyectar(puntos: Coordenada[], gps: Coordenada, radio = 40) {
  const norte = 111320;
  const este = norte * Math.cos((gps.latitude * Math.PI) / 180);
  const metros = [0];
  let minimo = radio ** 2;
  let siguiente = 0;
  let avance = 0;
  let conductor;
  for (let i = 1; i < puntos.length; i++) {
    const a = puntos[i - 1],
      b = puntos[i];
    const dx = (b.longitude - a.longitude) * este;
    const dy = (b.latitude - a.latitude) * norte;
    const largo2 = dx * dx + dy * dy;
    const largo = Math.sqrt(largo2);
    metros.push(metros[i - 1] + largo);
    if (!largo2) continue;
    const x = (gps.longitude - a.longitude) * este;
    const y = (gps.latitude - a.latitude) * norte;
    const t = Math.max(0, Math.min(1, (x * dx + y * dy) / largo2));
    const separacion = (x - t * dx) ** 2 + (y - t * dy) ** 2;
    if (separacion < minimo) {
      minimo = separacion;
      siguiente = t === 1 ? i + 1 : i;
      avance = metros[i - 1] + t * largo;
      // El sentido de la calle sigue siendo válido aun con la moto detenida.
      conductor = {
        longitude: a.longitude + t * (b.longitude - a.longitude),
        latitude: a.latitude + t * (b.latitude - a.latitude),
        rumbo: (Math.atan2(dx, dy) * 180) / Math.PI,
      };
    }
  }
  if (!conductor) return null;
  const total = metros[metros.length - 1];
  return {
    conductor,
    metros,
    avance,
    progreso: avance / total,
    siguiente,
    distancia: Math.sqrt(minimo),
  };
}

export function navegacionEnRuta(ruta: Ruta, gps: Coordenada) {
  const posicion = proyectar(ruta.puntos, gps);
  if (!posicion) return null;
  const { conductor, metros, avance, progreso } = posicion;
  const { maniobras } = ruta;
  let calle = '';
  for (const m of maniobras ?? []) {
    const distancia = metros[m.indice] - avance;
    const destino = m.tipo >= 4 && m.tipo <= 6;
    if (distancia <= 0 && !destino) {
      calle = m.calle;
      continue;
    }
    if (!(distancia >= 0)) continue;
    return { conductor, progreso, calle, paso: { ...m, destino, metros: Math.round(distancia) } };
  }
  return { conductor, progreso, calle, paso: null };
}

export function avisosDelRecorrido(ruta: Ruta, alertas: AlertaVial[]) {
  return alertas
    .flatMap((alerta) => {
      const punto = proyectar(ruta.puntos, {
        latitude: alerta.latitud,
        longitude: alerta.longitud,
      });
      return punto ? [{ alerta, progreso: punto.progreso }] : [];
    })
    .sort((a, b) => a.progreso - b.progreso);
}

export type Navegacion = NonNullable<ReturnType<typeof navegacionEnRuta>>;

// Antes de la primera coincidencia GPS, mostrar el inicio real de la línea.
// No usar esta referencia para calcular progreso ni para recuperar una señal perdida.
export function inicioDelRecorrido(ruta: Ruta) {
  const origen = ruta.puntos[0];
  return origen ? navegacionEnRuta(ruta, origen) : null;
}

// Los rótulos dibujados pueden ocultarse por colisión. Consultar las geometrías
// de las calles cargadas y descartar las que cruzan el sentido de la moto.
export function calleBajoLaMoto(moto: Navegacion['conductor'], vias: Feature[]) {
  const este = 111320 * Math.cos((moto.latitude * Math.PI) / 180);
  const rad = (moto.rumbo * Math.PI) / 180;
  const ux = Math.sin(rad),
    uy = Math.cos(rad);
  let mejor = 18 ** 2;
  let calle = '';
  for (const via of vias) {
    const nombre = via.properties?.['name:es'] || via.properties?.name;
    if (typeof nombre !== 'string' || !nombre) continue;
    const g = via.geometry;
    const lineas =
      g.type === 'LineString' ? [g.coordinates] : g.type === 'MultiLineString' ? g.coordinates : [];
    for (const linea of lineas)
      for (let i = 1; i < linea.length; i++) {
        const [lon, lat] = linea[i - 1];
        const dx = (linea[i][0] - lon) * este,
          dy = (linea[i][1] - lat) * 111320;
        const largo = dx * dx + dy * dy;
        if (!largo || (dx * ux + dy * uy) ** 2 < largo * 0.65) continue;
        const x = (moto.longitude - lon) * este,
          y = (moto.latitude - lat) * 111320;
        const t = Math.max(0, Math.min(1, (x * dx + y * dy) / largo));
        const d = (x - t * dx) ** 2 + (y - t * dy) ** 2;
        if (d < mejor) {
          mejor = d;
          calle = nombre;
        }
      }
  }
  return calle;
}
