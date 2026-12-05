import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';

import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  children: React.ReactNode;
  /** Botones fijos al pie (por ejemplo "Siguiente"). */
  pie?: React.ReactNode;
};

/** Contenedor para pantallas con formularios: scroll, teclado y ancho máximo. */
export function FormScreen({ children, pie }: Props) {
  const c = useTheme();
  return (
    <KeyboardAvoidingView
      style={[styles.flex, { backgroundColor: c.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 100 : 0}>
      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.contenido}
        keyboardShouldPersistTaps="handled">
        <View style={styles.ancho}>{children}</View>
      </ScrollView>
      {pie ? (
        <View style={[styles.pie, { borderTopColor: c.border, backgroundColor: c.card }]}>
          <View style={styles.ancho}>{pie}</View>
        </View>
      ) : null}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  contenido: {
    padding: Spacing.three,
    paddingBottom: Spacing.five,
  },
  ancho: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    gap: Spacing.three,
  },
  pie: {
    padding: Spacing.three,
    paddingBottom: Spacing.four,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
