import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { Icon, type NombreIcono } from './icon';

type Props = {
  texto: string;
  seleccionado?: boolean;
  onPress?: () => void;
  icono?: NombreIcono;
};

export function Chip({ texto, seleccionado = false, onPress, icono }: Props) {
  const c = useTheme();
  const colorTexto = seleccionado ? c.onPrimarySoft : c.text;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: seleccionado }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        {
          backgroundColor: seleccionado ? c.primarySoft : c.card,
          borderColor: seleccionado ? c.primary : c.border,
        },
        pressed && styles.presionado,
      ]}>
      <View style={styles.contenido}>
        {icono ? <Icon nombre={icono} color={colorTexto} size={16} /> : null}
        <Text style={[styles.texto, { color: colorTexto }]}>{texto}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: 36,
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.pill,
    borderWidth: 1,
    justifyContent: 'center',
  },
  contenido: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
  },
  texto: {
    fontSize: 14,
    fontWeight: 600,
  },
  presionado: {
    opacity: 0.8,
  },
});
