import type { BottomTabBarButtonProps } from 'expo-router/js-tabs';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Spacing } from '@/constants/theme';

import { Icon } from '@/components/ui/icon';
import { usePresion } from '@/hooks/use-presion';
import { useTheme } from '@/hooks/use-theme';

const DIAMETRO = 56;
/** Aro del color de la barra: despega el círculo sin usar sombra (docs/identidad-visual.md). */
const ARO = 4;

export function useEstiloBarra() {
  const c = useTheme();
  const { bottom } = useSafeAreaInsets();
  return {
    backgroundColor: c.card,
    borderTopColor: c.border,
    height: 64 + bottom,
    paddingTop: Spacing.one,
  };
}

/**
 * Botón de la pestaña Mapa, en el medio de la barra: un círculo más grande que
 * sobresale arriba. Verde para ir al mapa; lima, como las otras pestañas, cuando
 * ya estás ahí.
 */
export function BotonMapa({
  onPress,
  onLongPress,
  style,
  testID,
  'aria-selected': elegida,
}: BottomTabBarButtonProps) {
  const c = useTheme();
  const presion = usePresion();

  return (
    <View style={[style, styles.lugar]}>
      <Animated.View style={presion.estilo}>
        <Pressable
          testID={testID}
          role="tab"
          accessibilityLabel="Mapa"
          aria-selected={elegida}
          onPress={onPress}
          onLongPress={onLongPress}
          onPressIn={presion.alApretar}
          onPressOut={presion.alSoltar}
          style={[
            styles.circulo,
            { backgroundColor: elegida ? c.accent : c.primary, borderColor: c.card },
          ]}>
          <Icon nombre="mapa" color={elegida ? c.onAccent : c.onPrimary} size={28} />
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  lugar: {
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  circulo: {
    width: DIAMETRO + ARO * 2,
    height: DIAMETRO + ARO * 2,
    borderRadius: (DIAMETRO + ARO * 2) / 2,
    borderWidth: ARO,
    // Sobresale 20 px por encima del borde de la barra (que tiene 4 px de margen arriba).
    marginTop: -24,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
