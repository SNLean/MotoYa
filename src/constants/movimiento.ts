/**
 * Movimiento de MotoYa: corto, con intención y frenando al llegar.
 * Las reglas están en docs/identidad-visual.md (Movimiento). Las animaciones
 * de entrada y salida respetan «reducir movimiento» del teléfono: con eso
 * activado, Reanimated las saltea.
 */
import {
  cubicBezier,
  Easing,
  FadeIn,
  FadeInDown,
  FadeInLeft,
  FadeInRight,
  FadeOut,
} from 'react-native-reanimated';

const CURVA = [0.23, 1, 0.32, 1] as const;

/** Curva para las transiciones de estilo (`transitionTimingFunction`). */
export const FRENANDO = cubicBezier(...CURVA);

const frenando = Easing.bezier(...CURVA);

/** Un paso del registro que entra al avanzar (desde la derecha) o al volver (desde la izquierda). */
export const ENTRA_PASO_SIGUIENTE = FadeInRight.duration(220).easing(frenando);
export const ENTRA_PASO_ANTERIOR = FadeInLeft.duration(220).easing(frenando);

/** Lo que aparece por una respuesta (por ejemplo, los datos de la moto). */
export const APARECE = FadeInDown.duration(220).easing(frenando);
export const SUBE_PANEL_VIAL = FadeInDown.duration(300)
  .easing(frenando)
  .withInitialValues({ transform: [{ translateY: 80 }] });
export const DESAPARECE = FadeOut.duration(150);

/** Un mensaje de error que aparece debajo de un campo o de una pregunta. */
export const APARECE_ERROR = FadeIn.duration(150);
