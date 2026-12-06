/**
 * Paradas de la pestaña Mapa: una lista en orden en la que la última es el
 * destino. Son funciones puras: la pantalla guarda la lista solo en memoria
 * (decisión docs/decisiones/0016).
 */

export type Coordenada = { latitude: number; longitude: number };

export type Parada = {
  id: string;
  /** Lo que se muestra en la lista: la dirección buscada o la del punto tocado. */
  nombre: string;
  coordenada: Coordenada;
};

/** Destino incluido. Alcanza para un viaje con paradas y deja corta la lista del panel. */
export const MAX_PARADAS = 10;

/** Suma la parada al final (pasa a ser el destino). Si ya hay `MAX_PARADAS`, no cambia nada. */
export function agregarParada(paradas: Parada[], parada: Parada): Parada[] {
  if (paradas.length >= MAX_PARADAS) return paradas;
  return [...paradas, parada];
}

export function quitarParada(paradas: Parada[], id: string): Parada[] {
  return paradas.filter((p) => p.id !== id);
}

/** Mueve la parada un lugar antes (-1) o después (1). En las puntas no cambia nada. */
export function moverParada(paradas: Parada[], id: string, direccion: -1 | 1): Parada[] {
  const desde = paradas.findIndex((p) => p.id === id);
  const hasta = desde + direccion;
  if (desde < 0 || hasta < 0 || hasta >= paradas.length) return paradas;
  const nuevas = [...paradas];
  [nuevas[desde], nuevas[hasta]] = [nuevas[hasta], nuevas[desde]];
  return nuevas;
}

/** Nombre de un punto sin dirección conocida: "-31,4135; -64,1811". */
export function nombreDeCoordenada({ latitude, longitude }: Coordenada): string {
  const formato = (n: number) => n.toFixed(4).replace('.', ',');
  return `${formato(latitude)}; ${formato(longitude)}`;
}

export type Tramos = { origen: Coordenada; intermedias: Coordenada[]; destino: Coordenada };

/**
 * Arma la ruta: sale de donde estás (o, sin ubicación, de la primera parada),
 * pasa por las demás en orden y termina en la última. `null` si no alcanza.
 */
export function tramosDeLaRuta(ubicacion: Coordenada | null, paradas: Parada[]): Tramos | null {
  const puntos = paradas.map((p) => p.coordenada);
  if (ubicacion) puntos.unshift(ubicacion);
  if (puntos.length < 2) return null;
  return {
    origen: puntos[0],
    intermedias: puntos.slice(1, -1),
    destino: puntos[puntos.length - 1],
  };
}

/**
 * Caja que encierra la ruta, para encuadrarla en el mapa: `[[oeste, sur], [este, norte]]`,
 * como la pide MapLibre. `null` sin puntos.
 */
export function encuadreDeLaRuta(
  puntos: Coordenada[],
): [[number, number], [number, number]] | null {
  if (puntos.length === 0) return null;
  const latitudes = puntos.map((p) => p.latitude);
  const longitudes = puntos.map((p) => p.longitude);
  return [
    [Math.min(...longitudes), Math.min(...latitudes)],
    [Math.max(...longitudes), Math.max(...latitudes)],
  ];
}
