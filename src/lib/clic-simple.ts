/**
 * Un clic en el mapa de la web suma una parada, pero el doble clic es para
 * acercarlo. El navegador avisa los dos clics de un doble clic (el segundo con
 * `detail` 2), así que el primero espera un momento: si llega el segundo, no
 * se suma nada.
 */

type Opciones<T> = {
  /** Lo que espera un segundo clic antes de tomar el primero como simple. */
  esperaMs?: number;
  onClicSimple: (dato: T) => void;
};

export function crearClicSimple<T>({ esperaMs = 300, onClicSimple }: Opciones<T>) {
  let pendiente: { dato: T; espera: ReturnType<typeof setTimeout> } | null = null;

  const cancelar = () => {
    if (pendiente) clearTimeout(pendiente.espera);
    pendiente = null;
  };

  return {
    /** `clics` es el `detail` del evento: 1 en un clic, 2 en el segundo de un doble clic. */
    clic(dato: T, clics: number) {
      if (clics > 1) {
        cancelar();
        return;
      }
      // Un clic simple que llega antes del tiempo no es un doble clic: el anterior también vale.
      if (pendiente) {
        const anterior = pendiente.dato;
        cancelar();
        onClicSimple(anterior);
      }
      pendiente = {
        dato,
        espera: setTimeout(() => {
          pendiente = null;
          onClicSimple(dato);
        }, esperaMs),
      };
    },
    cancelar,
  };
}
