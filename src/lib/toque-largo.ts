/**
 * Mantener apretado el mapa para sumar una parada (decisión docs/decisiones/0016).
 * El mapa web dentro del teléfono no trae este gesto, así que se arma acá: avisa
 * si el dedo se queda quieto medio segundo. Moverlo o usar dos dedos (arrastrar o
 * pellizcar el mapa) lo cancela.
 */

type Opciones = {
  /** Cuánto hay que mantener apretado. */
  esperaMs?: number;
  /** Cuánto se puede mover el dedo sin que deje de contar como quieto. */
  toleranciaPx?: number;
  onToqueLargo: () => void;
};

export function crearToqueLargo({ esperaMs = 500, toleranciaPx = 10, onToqueLargo }: Opciones) {
  let espera: ReturnType<typeof setTimeout> | null = null;
  let inicio = { x: 0, y: 0 };

  const cancelar = () => {
    if (espera) clearTimeout(espera);
    espera = null;
  };

  return {
    empezar(x: number, y: number, dedos: number) {
      cancelar();
      if (dedos !== 1) return;
      inicio = { x, y };
      espera = setTimeout(() => {
        espera = null;
        onToqueLargo();
      }, esperaMs);
    },
    mover(x: number, y: number, dedos: number) {
      if (dedos !== 1 || Math.hypot(x - inicio.x, y - inicio.y) > toleranciaPx) cancelar();
    },
    terminar: cancelar,
  };
}
