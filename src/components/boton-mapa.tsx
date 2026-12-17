import { StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/hooks/use-theme';

/** Alto de la barra de pestañas sin contar el margen seguro de abajo. */
export const ALTO_BARRA = 56;

/** La barra de pestañas: plana, del color del fondo, con una línea fina arriba. */
export function useEstiloBarra() {
  const c = useTheme();
  const { bottom } = useSafeAreaInsets();
  return {
    backgroundColor: c.background,
    borderTopColor: c.border,
    borderTopWidth: StyleSheet.hairlineWidth,
    height: ALTO_BARRA + bottom,
    paddingTop: 6,
    elevation: 0,
  };
}
