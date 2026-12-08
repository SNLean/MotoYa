import { StyleSheet, View } from 'react-native';
import Animated, { css, cubicBezier, useReducedMotion } from 'react-native-reanimated';

import { ThemedText } from '@/components/themed-text';
import { Icon } from '@/components/ui/icon';
import { DESAPARECE, FRENANDO } from '@/constants/movimiento';
import { Colors, ColoresDelMapa } from '@/constants/theme';

/** El círculo del botón Mapa de la barra (src/components/boton-mapa.tsx). */
const DIAMETRO = 56;

/** Un latido y su onda: lento, porque se repite mientras espera. */
const CICLO_MS = 1600;

/** Si el mapa llega antes, ni se ve: así no parpadea una carga cortita. */
const DEMORA_MS = 300;

/** Para lo que va y vuelve en el lugar (docs/identidad-visual.md, Movimiento). */
const IDA_Y_VUELTA = cubicBezier(0.77, 0, 0.175, 1);

// El mapa es siempre claro, aunque el teléfono esté en oscuro: esta capa también.
const c = Colors.light;

type Props = {
  /** Lo que tapa la hoja de abajo: el logo queda en el medio de lo que se ve. */
  margenAbajo: number;
};

/**
 * Lo que se ve mientras arranca el mapa, del color de su tierra: el círculo
 * lima del botón Mapa da un latido y larga una onda, como una señal que sale.
 * La pantalla la saca cuando el mapa muestra las primeras calles, y se va con
 * un fundido. Con «reducir movimiento», el círculo no late ni larga la onda:
 * solo respira, con un cambio de opacidad.
 */
export function CargandoElMapa({ margenAbajo }: Props) {
  const sinMovimiento = useReducedMotion();

  return (
    <Animated.View
      exiting={DESAPARECE}
      style={[styles.capa, { paddingBottom: margenAbajo }]}
      accessible
      accessibilityLabel="Cargando el mapa"
      accessibilityState={{ busy: true }}>
      <Animated.View style={[styles.centro, sinMovimiento ? animar.apareceQuieto : animar.aparece]}>
        <View style={styles.logo}>
          {sinMovimiento ? null : (
            <Animated.View style={[styles.circulo, styles.onda, animar.onda]} />
          )}
          <Animated.View style={[styles.circulo, sinMovimiento ? animar.respira : animar.latido]}>
            <Icon nombre="mapa" color={c.onAccent} size={28} />
          </Animated.View>
        </View>
        <ThemedText type="small" style={styles.texto}>
          Cargando el mapa…
        </ThemedText>
      </Animated.View>
    </Animated.View>
  );
}

/** El círculo se achica apenas (nunca a cero) y vuelve: el empujón que larga la onda. */
const latido = css.keyframes({
  0: { transform: [{ scale: 1 }], animationTimingFunction: FRENANDO },
  0.1: { transform: [{ scale: 0.94 }], animationTimingFunction: FRENANDO },
  0.28: { transform: [{ scale: 1 }] },
  1: { transform: [{ scale: 1 }] },
});

/** Sale de abajo del círculo cuando vuelve, se agranda frenando y se desvanece. */
const onda = css.keyframes({
  0: { transform: [{ scale: 1 }], opacity: 0 },
  0.1: { transform: [{ scale: 1 }], opacity: 0.6, animationTimingFunction: FRENANDO },
  1: { transform: [{ scale: 2.2 }], opacity: 0 },
});

/** Con «reducir movimiento»: nada se mueve, solo cambia la opacidad. */
const respira = css.keyframes({
  0: { opacity: 1 },
  0.5: { opacity: 0.55 },
  1: { opacity: 1 },
});

const aparece = css.keyframes({
  from: { opacity: 0, transform: [{ scale: 0.96 }] },
  to: { opacity: 1, transform: [{ scale: 1 }] },
});

const apareceQuieto = css.keyframes({
  from: { opacity: 0 },
  to: { opacity: 1 },
});

const animar = css.create({
  latido: {
    animationName: latido,
    animationDuration: CICLO_MS,
    animationDelay: DEMORA_MS,
    animationIterationCount: 'infinite',
  },
  onda: {
    animationName: onda,
    animationDuration: CICLO_MS,
    animationDelay: DEMORA_MS,
    animationIterationCount: 'infinite',
  },
  respira: {
    animationName: respira,
    animationDuration: CICLO_MS,
    animationDelay: DEMORA_MS,
    animationTimingFunction: IDA_Y_VUELTA,
    animationIterationCount: 'infinite',
  },
  // Lo de adentro espera un momento y aparece; la tierra ya está desde el principio.
  aparece: {
    animationName: aparece,
    animationDuration: 220,
    animationDelay: DEMORA_MS,
    animationTimingFunction: FRENANDO,
    animationFillMode: 'both',
  },
  apareceQuieto: {
    animationName: apareceQuieto,
    animationDuration: 220,
    animationDelay: DEMORA_MS,
    animationTimingFunction: FRENANDO,
    animationFillMode: 'both',
  },
});

const styles = StyleSheet.create({
  capa: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: ColoresDelMapa.tierra,
  },
  centro: {
    alignItems: 'center',
    gap: 20,
  },
  logo: {
    width: DIAMETRO,
    height: DIAMETRO,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circulo: {
    width: DIAMETRO,
    height: DIAMETRO,
    borderRadius: DIAMETRO / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.accent,
  },
  onda: {
    position: 'absolute',
  },
  texto: {
    color: c.textSecondary,
  },
});
