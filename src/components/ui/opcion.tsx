import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { css, useReducedMotion } from 'react-native-reanimated';

import { ThemedText } from '@/components/themed-text';
import { FRENANDO } from '@/constants/movimiento';
import { Radius, Spacing } from '@/constants/theme';
import { usePresion } from '@/hooks/use-presion';
import { useTheme } from '@/hooks/use-theme';

import { Icon, type NombreIcono } from './icon';

type Props = {
  titulo: string;
  /** Una frase que cuenta qué pasa si la elegís. */
  descripcion?: string;
  icono: NombreIcono;
  elegida: boolean;
  onPress: () => void;
};

/**
 * Una respuesta grande para una pregunta con pocas opciones que cambian lo que
 * sigue («¿Tenés moto?»). Va dentro de un `View` con
 * `accessibilityRole="radiogroup"`. Elegida, el borde y el círculo pasan a verde.
 */
export function Opcion({ titulo, descripcion, icono, elegida, onPress }: Props) {
  const c = useTheme();
  const presion = usePresion();
  // Las transiciones de estilo no miran «reducir movimiento» solas: con eso activado, no hay.
  const conMovimiento = !useReducedMotion();
  const borde = elegida ? c.primary : c.borderStrong;

  return (
    <Animated.View style={presion.estilo}>
      <Pressable
        accessibilityRole="radio"
        accessibilityState={{ checked: elegida }}
        onPress={onPress}
        onPressIn={presion.alApretar}
        onPressOut={presion.alSoltar}>
        <Animated.View
          style={[
            styles.tarjeta,
            elegida && styles.tarjetaElegida,
            { backgroundColor: c.card, borderColor: borde },
            conMovimiento && transiciones.borde,
          ]}>
          <View style={[styles.icono, { backgroundColor: c.primarySoft }]}>
            <Icon nombre={icono} color={c.onPrimarySoft} size={22} />
          </View>
          <View style={styles.textos}>
            <ThemedText type="defaultBold">{titulo}</ThemedText>
            {descripcion ? (
              <ThemedText type="small" themeColor="textSecondary">
                {descripcion}
              </ThemedText>
            ) : null}
          </View>
          <Animated.View
            style={[styles.circulo, { borderColor: borde }, conMovimiento && transiciones.borde]}>
            <Animated.View
              style={[
                styles.punto,
                { backgroundColor: c.primary },
                elegida ? styles.puntoVisible : styles.puntoOculto,
                conMovimiento && transiciones.punto,
              ]}
            />
          </Animated.View>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

// Al elegir, el borde pasa a verde y el punto crece desde la mitad (nunca desde cero).
const transiciones = css.create({
  borde: {
    transitionProperty: 'borderColor',
    transitionDuration: 150,
    transitionTimingFunction: FRENANDO,
  },
  punto: {
    transitionProperty: ['opacity', 'transform'],
    transitionDuration: 180,
    transitionTimingFunction: FRENANDO,
  },
});

// Elegida, el borde pasa de 1,5 a 2 px; el margen interno baja medio punto para que nada se mueva.
const BORDE = 1.5;
const BORDE_ELEGIDA = 2;

const styles = StyleSheet.create({
  tarjeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
    borderWidth: BORDE,
    borderRadius: Radius.medium,
  },
  tarjetaElegida: {
    borderWidth: BORDE_ELEGIDA,
    padding: Spacing.three - (BORDE_ELEGIDA - BORDE),
  },
  icono: {
    width: 44,
    height: 44,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textos: {
    flex: 1,
    gap: Spacing.half,
  },
  circulo: {
    width: 22,
    height: 22,
    borderRadius: Radius.pill,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  punto: {
    width: 10,
    height: 10,
    borderRadius: Radius.pill,
  },
  puntoVisible: {
    opacity: 1,
    transform: [{ scale: 1 }],
  },
  puntoOculto: {
    opacity: 0,
    transform: [{ scale: 0.5 }],
  },
});
