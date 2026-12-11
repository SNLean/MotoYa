import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { APARECE } from '@/constants/movimiento';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const APARECE_FONDO = FadeIn.duration(150);

export function PanelInferior({ cerrar, children }: { cerrar: () => void; children: ReactNode }) {
  const c = useTheme();
  const inset = useSafeAreaInsets();
  return (
    <Modal transparent visible animationType="none" onRequestClose={cerrar}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.fondo}>
        <Animated.View entering={APARECE_FONDO} pointerEvents="none" style={styles.velo} />
        <Pressable style={StyleSheet.absoluteFill} accessible={false} onPress={cerrar} />
        <Animated.View
          entering={APARECE}
          accessibilityViewIsModal
          onAccessibilityEscape={cerrar}
          style={[
            styles.panel,
            { backgroundColor: c.card, paddingBottom: Math.max(inset.bottom, Spacing.three) },
          ]}>
          {children}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fondo: { flex: 1, justifyContent: 'flex-end', alignItems: 'center' },
  velo: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.5)' },
  panel: {
    width: '100%',
    maxWidth: MaxContentWidth,
    maxHeight: '90%',
    borderTopLeftRadius: Radius.large,
    borderTopRightRadius: Radius.large,
    padding: Spacing.four,
    gap: Spacing.two,
  },
});
