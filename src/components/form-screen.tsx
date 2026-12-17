import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';

import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  children: React.ReactNode;
  /** Botones fijos al pie (por ejemplo "Siguiente"). */
  pie?: React.ReactNode;
  /** En registros largos de iPhone, dejar el pie dentro del área desplazable. */
  registroLargo?: boolean;
};

/** Contenedor para pantallas con formularios: scroll, teclado y ancho máximo. */
export function FormScreen({ children, pie, registroLargo }: Props) {
  const c = useTheme();
  const ajusteNativo = Platform.OS === 'ios' && !!registroLargo;
  return (
    <KeyboardAvoidingView
      style={[styles.flex, { backgroundColor: c.background }]}
      enabled={!ajusteNativo}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 100 : 0}>
      <ScrollView
        style={styles.flex}
        automaticallyAdjustKeyboardInsets={ajusteNativo}
        keyboardDismissMode={ajusteNativo ? 'interactive' : 'none'}
        contentContainerStyle={styles.contenido}
        keyboardShouldPersistTaps="handled">
        <View style={styles.ancho}>
          {children}
          {ajusteNativo ? pie : null}
        </View>
      </ScrollView>
      {pie && !ajusteNativo ? (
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
