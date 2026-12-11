import { Modal, Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  visible: boolean;
  titulo: string;
  mensaje: string;
  /** Texto del botón que confirma (p. ej. «Borrar»). */
  confirmar: string;
  onConfirmar: () => void;
  onCancelar: () => void;
  cargando?: boolean;
};

/**
 * Cartel para confirmar una acción que borra algo. Es propio (un `Modal`) y no
 * `Alert.alert`, que en la web no muestra nada. Tocar afuera o «atrás» cancela.
 */
export function Confirmacion({
  visible,
  titulo,
  mensaje,
  confirmar,
  onConfirmar,
  onCancelar,
  cargando = false,
}: Props) {
  const c = useTheme();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancelar}>
      <View style={styles.fondo}>
        {/* Tocar afuera cancela. */}
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onCancelar}
          accessibilityRole="button"
          accessibilityLabel="Cancelar"
        />
        <View
          style={[styles.cartel, { backgroundColor: c.card, borderColor: c.border }]}
          accessibilityViewIsModal
          accessibilityRole="alert">
          <ThemedText type="subtitle">{titulo}</ThemedText>
          <ThemedText themeColor="textSecondary">{mensaje}</ThemedText>
          <View style={styles.botones}>
            <Button
              titulo="Cancelar"
              variante="secundario"
              deshabilitado={cargando}
              onPress={onCancelar}
              style={styles.flex}
            />
            <Button
              titulo={confirmar}
              icono="borrar"
              variante="peligro"
              cargando={cargando}
              onPress={onConfirmar}
              style={styles.flex}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  fondo: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.four,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  cartel: {
    width: '100%',
    maxWidth: MaxContentWidth / 1.6,
    gap: Spacing.three,
    padding: Spacing.four,
    borderRadius: Radius.large,
    borderWidth: 1,
  },
  botones: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
});
