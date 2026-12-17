import { KeyboardAvoidingView, Modal, Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Composer } from '@/components/composer';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { RutaCompartida } from '@/lib/ruta-compartida';
import { useAppStore } from '@/store/app-store';

type Props = {
  /** Una ruta ya recorrida para publicar, o «grabar» para empezar una. */
  inicial: RutaCompartida | 'grabar';
  cerrar: () => void;
  grabar: () => void;
};

/** Desde el mapa: empezar a grabar un recorrido o publicar el que se acaba de hacer. */
export function CrearRecorrido({ inicial, cerrar, grabar }: Props) {
  const yo = useAppStore((s) => s.yo);
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const ruta = typeof inicial === 'object' ? inicial : null;

  if (!yo) return null;
  return (
    <Modal visible animationType="slide" onRequestClose={cerrar}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1, backgroundColor: c.background }}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            paddingTop: insets.top + Spacing.three,
            paddingHorizontal: Spacing.three,
            paddingBottom: insets.bottom + Spacing.four,
            gap: Spacing.three,
          }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <ThemedText type="subtitle" style={{ flex: 1 }}>
              {ruta ? 'Compartir ruta' : 'Grabar recorrido'}
            </ThemedText>
            <Button compacto variante="texto" titulo="Cancelar" onPress={cerrar} />
          </View>
          {ruta ? (
            <Composer yo={yo} ruta={ruta} alPublicar={cerrar} />
          ) : (
            <>
              <ThemedText themeColor="textSecondary">
                Dejá el mapa abierto mientras andás. No empieces ni termines en tu casa.
              </ThemedText>
              <Button titulo="Empezar a grabar" onPress={grabar} />
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}
