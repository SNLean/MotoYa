import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { css, useReducedMotion } from 'react-native-reanimated';

import { ThemedText } from '@/components/themed-text';
import { FRENANDO } from '@/constants/movimiento';
import { Radius, Spacing } from '@/constants/theme';
import { usePresion } from '@/hooks/use-presion';
import { useTheme } from '@/hooks/use-theme';

import { Icon } from './icon';

type Props = {
  /** Lo que la persona acepta o elige al marcarla. */
  etiqueta: string;
  marcada: boolean;
  onCambiar: (marcada: boolean) => void;
  error?: string;
  /**
   * Va debajo de la etiqueta, fuera de lo que se toca para marcar (por
   * ejemplo, los enlaces para leer lo que se acepta).
   */
  children?: ReactNode;
};

/**
 * Una casilla para marcar algo que se acepta o se elige por sí o por no. Se
 * toca toda la fila (cuadrado y etiqueta). Marcada, el cuadrado se llena de
 * verde con un tilde; con error, el borde pasa a rojo y el mensaje va abajo.
 */
export function Casilla({ etiqueta, marcada, onCambiar, error, children }: Props) {
  const c = useTheme();
  const presion = usePresion();
  // Las transiciones de estilo no miran «reducir movimiento» solas: con eso activado, no hay.
  const conMovimiento = !useReducedMotion();
  const borde = error && !marcada ? c.danger : marcada ? c.primary : c.borderStrong;

  return (
    <View style={styles.contenedor}>
      <Animated.View style={presion.estilo}>
        <Pressable
          accessibilityRole="checkbox"
          // `aria-checked` y no `accessibilityState`: react-native-web solo lee el primero.
          aria-checked={marcada}
          accessibilityLabel={etiqueta}
          accessibilityHint={error}
          onPress={() => onCambiar(!marcada)}
          onPressIn={presion.alApretar}
          onPressOut={presion.alSoltar}
          hitSlop={Spacing.one}
          style={styles.fila}>
          <Animated.View
            style={[
              styles.cuadrado,
              { borderColor: borde, backgroundColor: marcada ? c.primary : c.card },
              conMovimiento && transiciones.cuadrado,
            ]}>
            <Animated.View
              style={[
                marcada ? styles.tildeVisible : styles.tildeOculto,
                conMovimiento && transiciones.tilde,
              ]}>
              <Icon nombre="check" color={c.onPrimary} size={16} />
            </Animated.View>
          </Animated.View>
          <ThemedText style={styles.etiqueta}>{etiqueta}</ThemedText>
        </Pressable>
      </Animated.View>
      {children ? <View style={styles.debajo}>{children}</View> : null}
      {error && !marcada ? (
        <ThemedText
          type="small"
          themeColor="danger"
          accessibilityLiveRegion="polite"
          style={styles.debajo}>
          {error}
        </ThemedText>
      ) : null}
    </View>
  );
}

// Al marcar, el cuadrado se llena de verde y el tilde crece desde la mitad (nunca desde cero).
const transiciones = css.create({
  cuadrado: {
    transitionProperty: ['borderColor', 'backgroundColor'],
    transitionDuration: 150,
    transitionTimingFunction: FRENANDO,
  },
  tilde: {
    transitionProperty: ['opacity', 'transform'],
    transitionDuration: 180,
    transitionTimingFunction: FRENANDO,
  },
});

const LADO = 24;

const styles = StyleSheet.create({
  contenedor: {
    gap: Spacing.one,
  },
  fila: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.two,
  },
  cuadrado: {
    width: LADO,
    height: LADO,
    borderWidth: 2,
    borderRadius: Radius.small,
    alignItems: 'center',
    justifyContent: 'center',
  },
  etiqueta: {
    flex: 1,
  },
  // La etiqueta y lo de abajo quedan alineados después del cuadrado.
  debajo: {
    marginLeft: LADO + Spacing.two,
  },
  tildeVisible: {
    opacity: 1,
    transform: [{ scale: 1 }],
  },
  tildeOculto: {
    opacity: 0,
    transform: [{ scale: 0.5 }],
  },
});
