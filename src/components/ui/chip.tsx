import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { Fuentes, Radius, Spacing } from '@/constants/theme';
import { usePresion } from '@/hooks/use-presion';
import { useTheme } from '@/hooks/use-theme';

import { Icon, type NombreIcono } from './icon';

type Props = {
  texto: string;
  seleccionado?: boolean;
  onPress?: () => void;
  icono?: NombreIcono;
};

/** Elegido, se invierte como un cartel pintado: fondo de tinta y letra del color del fondo. */
export function Chip({ texto, seleccionado = false, onPress, icono }: Props) {
  const c = useTheme();
  const presion = usePresion();
  const colorTexto = seleccionado ? c.background : c.text;

  return (
    <Animated.View style={presion.estilo}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ selected: seleccionado }}
        onPress={onPress}
        onPressIn={presion.alApretar}
        onPressOut={presion.alSoltar}
        style={[
          styles.chip,
          {
            backgroundColor: seleccionado ? c.text : c.backgroundElement,
          },
        ]}>
        <View style={styles.contenido}>
          {icono ? <Icon nombre={icono} color={colorTexto} size={16} /> : null}
          <Text style={[styles.texto, { color: colorTexto }]}>{texto}</Text>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: 44,
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.small,
    justifyContent: 'center',
  },
  contenido: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
  },
  texto: {
    fontFamily: Fuentes.semibold,
    fontSize: 14,
  },
});
