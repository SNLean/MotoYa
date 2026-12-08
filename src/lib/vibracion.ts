import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

/**
 * Vibraciones cortas para confirmar una acción (docs/identidad-visual.md, Movimiento).
 * En la web no vibra, y si el teléfono no puede, no pasa nada.
 */

/** Un toque suave: al marcar un «me gusta». */
export function vibrarSuave() {
  if (Platform.OS === 'web') return;
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
}

/** Salió bien: al aceptar un pedido. */
export function vibrarExito() {
  if (Platform.OS === 'web') return;
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
}
