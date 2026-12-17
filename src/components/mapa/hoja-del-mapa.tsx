import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { ThemedText } from '@/components/themed-text';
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
  velocidad?: number | null;
  onReportar?: () => void;
  detalle?: ReactNode;
  calle: string;
  inferior: number;
  children: ReactNode;
};

/**
 * Hoja de abajo de la pestaña Mapa. Se arrastra hacia abajo para esconderla
 * (queda la manija) y hacia arriba para volver a verla; tocar la manija hace lo
 * mismo. Un movimiento rápido alcanza, aunque sea corto. El arrastre corre en el
 * hilo de la interfaz: la pantalla se entera recién cuando la hoja se suelta.
 * No lleva nada que se escriba: el buscador se abre arriba de todo, así que el
 * teclado nunca la tapa.
 */
export function HojaDelMapa({
  abierta,
  onCambiar,
  onAltoVisible,
  velocidad,
  onReportar,
  detalle,
  calle,
  inferior,
  children,
}: Props) {
  const c = useTheme();
  const [alto, setAlto] = useState(0);
  const [resumen, setResumen] = useState(0);
  const { height } = useWindowDimensions();
  const conDetalle = !!detalle;
  const minimo = ALTO_DE_LA_MANIJA + (conDetalle ? resumen : inferior);
  // 0: abierta; 1: escondida.
  const escondida = useSharedValue(abierta ? 0 : 1);
  const haciaDonde = useSharedValue(abierta ? 0 : 1);
  const alComenzar = useSharedValue(0);
  const recorrido = useSharedValue(detalle ? Math.min(height * 0.78, 600) - ALTO_DE_LA_MANIJA : 1);

  // Cuando la pantalla la abre o la cierra (por ejemplo, al elegir un punto).
  // Si ya va para ahí porque la soltó el dedo, no se la frena.
  useEffect(() => {
    const objetivo = abierta ? 0 : 1;
    if (haciaDonde.get() === objetivo) return;
    haciaDonde.set(objetivo);
    escondida.set(withSpring(objetivo, RESORTE));
  }, [abierta, escondida, haciaDonde]);

  useEffect(() => {
    if (!alto || (conDetalle && !resumen)) return;
    recorrido.set(Math.max(1, alto - minimo));
    // La hoja de navegación se superpone al mapa sin mover la cámara al desplegarse.
    if (alto > 0) onAltoVisible(abierta && !conDetalle ? alto : minimo);
  }, [abierta, alto, minimo, conDetalle, resumen, onAltoVisible, recorrido]);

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
    <>
      {detalle && abierta && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Cerrar detalle del recorrido"
          onPress={() => onCambiar(false)}
          style={[StyleSheet.absoluteFill, { backgroundColor: '#0007' }]}
        />
      )}
      {onReportar && (
        <Animated.View style={[styles.reporte, { bottom: alto + Spacing.three }, estilo]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Reportar una situación vial"
            onPress={onReportar}
            style={({ pressed }) => [styles.boton, { opacity: pressed ? 0.75 : 1 }]}>
            <ThemedText type="title" maxFontSizeMultiplier={1} style={styles.signo}>
              !
            </ThemedText>
          </Pressable>
        </Animated.View>
      )}
      <GestureDetector gesture={arrastre}>
        <Animated.View
          onLayout={(e) => setAlto(e.nativeEvent.layout.height)}
          style={[
            styles.hoja,
            { backgroundColor: c.card, borderColor: c.border, paddingBottom: inferior },
            conDetalle && { height: Math.min(height * 0.78, 600) },
            estilo,
          ]}>
          {velocidad !== undefined && !(detalle && abierta) && (
            <Velocimetro velocidad={velocidad} />
          )}
          {!!calle && !abierta && (
            <View pointerEvents="none" style={[styles.calle, { backgroundColor: c.card }]}>
              <ThemedText
                type="defaultBold"
                numberOfLines={2}
                adjustsFontSizeToFit
                minimumFontScale={0.8}
                style={{ textAlign: 'center' }}>
                {calle}
              </ThemedText>
            </View>
          )}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={abierta ? 'Esconder el panel' : 'Mostrar el panel'}
            onPress={() => onCambiar(!abierta)}
            hitSlop={{ top: Spacing.two, bottom: Spacing.two }}
            style={styles.manija}>
            <View style={[styles.barrita, { backgroundColor: c.borderStrong }]} />
          </Pressable>
          <View
            style={[styles.contenido, conDetalle && { paddingBottom: Spacing.three + inferior }]}
            // Escondida, lo de adentro no se lee ni se toca.
            onLayout={(e) => setResumen(e.nativeEvent.layout.height)}
            pointerEvents={abierta || detalle ? 'auto' : 'none'}
            accessibilityElementsHidden={!abierta && !detalle}
            importantForAccessibility={abierta || detalle ? 'auto' : 'no-hide-descendants'}>
            {children}
          </View>
          {detalle && (
            <View
              style={{ flex: 1 }}
              pointerEvents={abierta ? 'auto' : 'none'}
              accessibilityElementsHidden={!abierta}
              importantForAccessibility={abierta ? 'auto' : 'no-hide-descendants'}>
              {detalle}
            </View>
          )}
        </Animated.View>
      </GestureDetector>
    </>
  );
}

/** Hasta dónde llegaría un movimiento si el dedo siguiera, frenando como en iOS. */
function proyectar(velocidad: number) {
  'worklet';
  const frenado = 0.998;
  return ((velocidad / 1000) * frenado) / (1 - frenado);
}

export function Velocimetro({ velocidad }: { velocidad: number | null }) {
  return (
    <View
      pointerEvents="none"
      accessible
      accessibilityLabel={
        velocidad === null ? 'Velocidad no disponible' : `${velocidad} kilómetros por hora`
      }
      style={styles.velocimetro}>
      <ThemedText type="title" maxFontSizeMultiplier={1.05} style={styles.lectura}>
        {velocidad ?? '—'}
      </ThemedText>
      <ThemedText type="caption" maxFontSizeMultiplier={1.1} style={{ color: '#ecf1ef' }}>
        km/h
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  calle: {
    position: 'absolute',
    bottom: '100%',
    marginBottom: Spacing.three,
    alignSelf: 'center',
    maxWidth: '46%',
    borderRadius: 28,
    paddingVertical: 8,
    paddingHorizontal: 14,
    boxShadow: '0 2px 8px rgba(0,0,0,0.24)',
  },
  reporte: { position: 'absolute', right: Spacing.three },
  boton: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFBE39',
    borderColor: '#fff',
    borderWidth: 3,
    boxShadow: '0 3px 8px rgba(0,0,0,0.22)',
  },
  signo: { fontSize: 36, lineHeight: 42, color: '#201B10' },
  velocimetro: {
    position: 'absolute',
    bottom: '100%',
    marginBottom: Spacing.three,
    left: Spacing.three,
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#303639',
    borderColor: '#1d2225',
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 2px 6px rgba(0, 0, 0, 0.18)',
  },
  lectura: { color: '#fff', fontSize: 30, lineHeight: 33, fontVariant: ['tabular-nums'] },
  hoja: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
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
