import type { Publicacion } from '@/types/models';
import { proyectar } from './indicaciones';
import type { Coordenada, Parada, Tramos } from './paradas';
import type { Ruta } from './ruta';

export type RutaCompartida = {
  tipo: 'planificada' | 'recorrida';
  puntos: Coordenada[];
  paradas: Parada[];
  distanciaMetros: number;
  duracionSegundos: number;
};

// Medir sobre la línea para no mover otra calle cercana en una curva o cruce.
export function tomarTramo(puntos: Coordenada[], desde: Coordenada, radio: number) {
  const tramo = proyectar(puntos, desde, Infinity);
  if (!tramo || tramo.progreso <= 0 || tramo.progreso >= 1 || !(radio > 0)) return;
  const { metros, avance, siguiente } = tramo;
  const vecino =
    avance - metros[siguiente - 1] < metros[siguiente] - avance ? siguiente - 1 : siguiente;
  const insertar =
    puntos.length < 3000 &&
    (vecino === 0 || vecino === puntos.length - 1 || Math.abs(metros[vecino] - avance) > radio / 6);
  const indice = insertar ? siguiente : Math.max(1, Math.min(vecino, puntos.length - 2));
  const centro = insertar ? tramo.conductor : puntos[indice];
  const base = puntos.slice();
  if (insertar) {
    base.splice(indice, 0, centro);
    metros.splice(indice, 0, avance);
  }
  const pesos = metros.map((m) => Math.max(0, 1 - Math.abs(m - metros[indice]) / radio));
  return (hasta: Coordenada) => {
    const nuevos = base.slice();
    for (let i = 1; i < base.length - 1; i++) {
      if (pesos[i] === 0) continue;
      nuevos[i] =
        i === indice
          ? hasta
          : {
              latitude: base[i].latitude + pesos[i] * (hasta.latitude - centro.latitude),
              longitude: base[i].longitude + pesos[i] * (hasta.longitude - centro.longitude),
            };
    }
    return nuevos;
  };
}

// Las guías viven en el borrador, nunca en las paradas de la publicación.
export type BorradorRuta = { ruta: RutaCompartida; guias: Coordenada[] };

export async function ajustarTrazado(
  borrador: BorradorRuta,
  desde: Coordenada,
  hasta: Coordenada,
  indice: number,
  calcular: (tramos: Tramos) => Promise<Ruta>,
): Promise<BorradorRuta> {
  const { ruta } = borrador;
  const guias = borrador.guias.slice();
  const { puntos, paradas } = ruta;
  if (indice >= 0 && indice < guias.length) guias[indice] = hasta;
  else {
    if (guias.length >= 9) throw new Error('Ya hay nueve ajustes. Mové uno de los puntos blancos.');
    const avance = (p: Coordenada) => proyectar(puntos, p, Infinity)?.avance ?? 0;
    const inicio = avance(desde);
    const posterior = guias.findIndex((p) => avance(p) > inicio);
    guias.splice(posterior < 0 ? guias.length : posterior, 0, hasta);
  }
  const origen = puntos[0];
  const destino = puntos[puntos.length - 1];
  const nueva = await calcular({ origen, destino, intermedias: guias });
  const linea = nueva.puntos.slice();
  if (
    linea.length < 2 ||
    !cercaDe(linea[0], origen) ||
    !cercaDe(linea[linea.length - 1], destino)
  ) {
    throw new Error('No se pudo ajustar el camino sin mover los extremos.');
  }
  linea[0] = origen;
  linea[linea.length - 1] = destino;
  const ajustada = armarRutaCompartida(
    'planificada',
    linea,
    paradas,
    nueva.distanciaMetros,
    nueva.duracionSegundos,
  );
  const alineadas = guias.map((p) => {
    const tramo = proyectar(ajustada.puntos, p);
    if (!tramo)
      throw new Error('No encontramos una calle por ese punto. Probá más cerca del camino.');
    const { latitude, longitude } = tramo.conductor;
    return { latitude, longitude };
  });
  return { ruta: ajustada, guias: alineadas };
}

// El proveedor solo recibe el acceso. El resto se copia de la publicación.
export async function sumarAlRecorrido(
  ruta: RutaCompartida,
  gps: Coordenada,
  calcular: (tramos: Tramos) => Promise<Ruta>,
): Promise<Ruta> {
  const union = proyectar(ruta.puntos, gps, Infinity);
  if (!union || union.progreso >= 1)
    throw new Error('El punto más cercano es la llegada. Elegí salir desde el inicio de la ruta.');
  const { latitude, longitude } = union.conductor;
  const destino = { latitude, longitude };
  const acceso =
    union.distancia < 40 ? null : await calcular({ origen: gps, destino, intermedias: [] });
  const puntos = acceso?.puntos.slice() ?? [];
  if (acceso) {
    const fin = acceso.puntos.at(-1);
    if (
      !fin ||
      acceso.puntos.length < 2 ||
      !cercaDe(fin, destino) ||
      !cercaDe(acceso.puntos[0], gps)
    ) {
      throw new Error('No encontramos un acceso por calles al recorrido publicado.');
    }
    if (fin.latitude === latitude && fin.longitude === longitude) puntos.pop();
  }
  return {
    puntos: [...puntos, destino, ...ruta.puntos.slice(union.siguiente)],
    distanciaMetros: (acceso?.distanciaMetros ?? 0) + ruta.distanciaMetros * (1 - union.progreso),
    duracionSegundos:
      (acceso?.duracionSegundos ?? 0) + ruta.duracionSegundos * (1 - union.progreso),
    maniobras: acceso?.maniobras?.filter((m) => m.tipo < 4 || m.tipo > 6),
  };
}

export function cercaDe(a: Coordenada, b: Coordenada) {
  return (
    Math.hypot(
      a.latitude - b.latitude,
      (a.longitude - b.longitude) * Math.cos((b.latitude * Math.PI) / 180),
    ) *
      111320 <
    40
  );
}

/** El mapa necesita el original; para quitar el guardado se abre la publicación marcada. */
export function rutasGuardadas(ids: string[], publicaciones: Publicacion[]) {
  const porId = new Map(publicaciones.map((p) => [p.id, p]));
  const vistas = new Set<string>();
  return ids.flatMap((guardadoId) => {
    const guardada = porId.get(guardadoId);
    const original = guardada?.repostDe ? porId.get(guardada.repostDe) : guardada;
    if (!original?.ruta || vistas.has(original.id)) return [];
    vistas.add(original.id);
    return [{ id: original.id, ruta: original.ruta, guardadoId }];
  });
}

function punto({ latitude, longitude }: Coordenada): Coordenada {
  if (!(
    Number.isFinite(latitude) &&
    Math.abs(latitude) <= 90 &&
    Number.isFinite(longitude) &&
    Math.abs(longitude) <= 180
  )) {
    throw new Error('El recorrido tiene coordenadas inválidas.');
  }
  // No serializar la lectura GPS completa (velocidad, altura, rumbo, etc.).
  return { latitude, longitude };
}

export function armarRutaCompartida(
  tipo: RutaCompartida['tipo'],
  trazado: Coordenada[],
  paradas: Parada[],
  metros: number,
  segundos: number,
): RutaCompartida {
  if (
    trazado.length < 2 ||
    paradas.length > 8 ||
    paradas.length === 1 ||
    !(metros > 0 && metros <= 10_000_000 && segundos > 0 && segundos <= 604_800)
  ) {
    throw new Error('Revisá las paradas, la distancia y la duración del recorrido.');
  }
  const cantidad = Math.min(3000, trazado.length);
  const puntos = Array.from({ length: cantidad }, (_, i) =>
    punto(trazado[Math.round((i * (trazado.length - 1)) / (cantidad - 1))]),
  );
  const origen = puntos[0];
  const destino = puntos[puntos.length - 1];
  if (!puntos.some((p) => p.latitude !== origen.latitude || p.longitude !== origen.longitude)) {
    throw new Error('Todavía no hay suficiente movimiento para compartir.');
  }
  const escalas = paradas.length
    ? paradas
    : [
        { nombre: 'Inicio', coordenada: origen },
        { nombre: 'Llegada', coordenada: destino },
      ];
  return {
    tipo,
    puntos,
    paradas: escalas.map(({ nombre, coordenada }, i) => ({
      nombre: Array.from(nombre.trim() || `Punto ${i + 1}`)
        .slice(0, 100)
        .join(''),
      coordenada: i === 0 ? origen : i === escalas.length - 1 ? destino : punto(coordenada),
    })),
    distanciaMetros: Math.max(1, Math.round(metros)),
    duracionSegundos: Math.max(1, Math.round(segundos)),
  };
}
