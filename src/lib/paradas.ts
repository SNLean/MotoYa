/**
 * Paradas de la pestaña Mapa. Por ahora hay una sola, el destino (decisión
 * docs/decisiones/0018): las paradas intermedias quedan para más adelante, pero
 * los tramos de la ruta y la función `calcular-ruta` ya las aceptan. Son
 * funciones puras: la pantalla guarda el destino solo en memoria (decisión
 * docs/decisiones/0016).
 */

export type Coordenada = { latitude: number; longitude: number };

export type Parada = {
  /** Lo que se muestra: la dirección buscada o la del punto tocado. */
  nombre: string;
  coordenada: Coordenada;
};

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
export function tramosDeLaRuta(
  ubicacion: Coordenada | null,
  paradas: Parada[],
  invertida = false,
): Tramos | null {
  const puntos = paradas.map((p) => p.coordenada);
  if (ubicacion) puntos.unshift(ubicacion);
  if (invertida) puntos.reverse();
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
