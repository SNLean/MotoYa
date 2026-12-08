import { useEffect, useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** Lo que queda a la vista con la hoja escondida: la manija. */
export const ALTO_DE_LA_MANIJA = 32;

/** El resorte de una hoja (docs/identidad-visual.md, Movimiento). Con «reducir movimiento», salta. */
const RESORTE = {
  duration: 300,
  dampingRatio: 0.8,
  overshootClamping: true,
  reduceMotion: ReduceMotion.System,
};

type Props = {
  abierta: boolean;
  /** Se arrastró o se tocó la manija. */
  onCambiar: (abierta: boolean) => void;
  /** Lo que se ve de la hoja, ya quieta: tapa la parte de abajo del mapa. */
  onAltoVisible: (alto: number) => void;
  children: ReactNode;
};

/**
 * Hoja de abajo de la pestaña Mapa. Se arrastra hacia abajo para esconderla
 * (queda la manija) y hacia arriba para volver a verla; tocar la manija hace lo
 * mismo. Un movimiento rápido alcanza, aunque sea corto. El arrastre corre en el
 * hilo de la interfaz: la pantalla se entera recién cuando la hoja se suelta.
 */
export function HojaDelMapa({ abierta, onCambiar, onAltoVisible, children }: Props) {
  const c = useTheme();
  const [alto, setAlto] = useState(0);
  // 0: abierta; 1: escondida.
  const escondida = useSharedValue(abierta ? 0 : 1);
  const haciaDonde = useSharedValue(abierta ? 0 : 1);
  const alComenzar = useSharedValue(0);
  const recorrido = useSharedValue(1);

  // Cuando la pantalla la abre o la cierra (por ejemplo, al elegir un punto).
  // Si ya va para ahí porque la soltó el dedo, no se la frena.
  useEffect(() => {
    const objetivo = abierta ? 0 : 1;
    if (haciaDonde.get() === objetivo) return;
    haciaDonde.set(objetivo);
    escondida.set(withSpring(objetivo, RESORTE));
  }, [abierta, escondida, haciaDonde]);

  useEffect(() => {
    recorrido.set(Math.max(1, alto - ALTO_DE_LA_MANIJA));
    if (alto > 0) onAltoVisible(abierta ? alto : ALTO_DE_LA_MANIJA);
  }, [abierta, alto, onAltoVisible, recorrido]);

  const arrastre = usePanGesture({
    // Recién se mueve con intención vertical: un toque sigue siendo un toque.
    activeOffsetY: [-10, 10],
    onActivate: () => {
      'worklet';
      cancelAnimation(escondida);
      alComenzar.set(escondida.get());
    },
    onUpdate: (e) => {
      'worklet';
      const siguiente = alComenzar.get() + e.translationY / recorrido.get();
      // Abierta está pegada a la barra de abajo: no sube más.
      escondida.set(Math.min(1, Math.max(0, siguiente)));
    },
    onDeactivate: (e) => {
      'worklet';
      // Dónde frenaría el dedo si siguiera: un movimiento rápido y corto alcanza.
      const proyectado = escondida.get() + proyectar(e.velocityY) / recorrido.get();
      const objetivo = proyectado > 0.5 ? 1 : 0;
      haciaDonde.set(objetivo);
      escondida.set(withSpring(objetivo, { ...RESORTE, velocity: e.velocityY / recorrido.get() }));
      scheduleOnRN(onCambiar, objetivo === 0);
    },
  });

  const estilo = useAnimatedStyle(() => ({
    transform: [{ translateY: escondida.get() * recorrido.get() }],
  }));

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.abajo}
      pointerEvents="box-none">
      <GestureDetector gesture={arrastre}>
        <Animated.View
          onLayout={(e) => setAlto(e.nativeEvent.layout.height)}
          style={[styles.hoja, { backgroundColor: c.card, borderColor: c.border }, estilo]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={abierta ? 'Esconder el panel' : 'Mostrar el panel'}
            onPress={() => onCambiar(!abierta)}
            hitSlop={{ top: Spacing.two, bottom: Spacing.two }}
            style={styles.manija}>
            <View style={[styles.barrita, { backgroundColor: c.borderStrong }]} />
          </Pressable>
          <View
            style={styles.contenido}
            // Escondida, lo de adentro no se lee ni se toca.
            pointerEvents={abierta ? 'auto' : 'none'}
            accessibilityElementsHidden={!abierta}
            importantForAccessibility={abierta ? 'auto' : 'no-hide-descendants'}>
            {children}
          </View>
        </Animated.View>
      </GestureDetector>
    </KeyboardAvoidingView>
  );
}

/** Hasta dónde llegaría un movimiento si el dedo siguiera, frenando como en iOS. */
function proyectar(velocidad: number) {
  'worklet';
  const frenado = 0.998;
  return ((velocidad / 1000) * frenado) / (1 - frenado);
}

const styles = StyleSheet.create({
  abajo: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
  hoja: {
    borderTopLeftRadius: Radius.large,
    borderTopRightRadius: Radius.large,
    borderWidth: 1,
    borderBottomWidth: 0,
  },
  manija: {
    height: ALTO_DE_LA_MANIJA,
    alignItems: 'center',
    justifyContent: 'center',
  },
  barrita: {
    width: 36,
    height: 4,
    borderRadius: Radius.pill,
  },
  contenido: {
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.three,
    gap: Spacing.two,
  },
});
