import { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

const ACHICADO = 0.97;
const DURACION_MS = 120;
const FRENANDO = Easing.out(Easing.quad);

/**
 * Lo que se toca se achica un poco al apretarlo y vuelve al soltarlo
 * (docs/identidad-visual.md, Movimiento). Con «reducir movimiento» activado
 * en el teléfono, Reanimated salta directo al final y no se anima.
 */
export function usePresion() {
  const escala = useSharedValue(1);
  const estilo = useAnimatedStyle(() => ({ transform: [{ scale: escala.get() }] }));

  return {
    estilo,
    alApretar: () => {
      escala.set(withTiming(ACHICADO, { duration: DURACION_MS, easing: FRENANDO }));
    },
    alSoltar: () => {
      escala.set(withTiming(1, { duration: DURACION_MS, easing: FRENANDO }));
    },
  };
}
