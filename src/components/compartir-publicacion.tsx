import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Icon } from '@/components/ui/icon';
import { PanelInferior } from '@/components/ui/panel-inferior';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { mensajeDeError } from '@/lib/datos/error';
import { useAppStore } from '@/store/app-store';
import type { Publicacion } from '@/types/models';

export function CompartirPublicacion({
  original,
  cerrar,
}: {
  original: Publicacion;
  cerrar: () => void;
}) {
  const router = useRouter();
  const c = useTheme();
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');
  const pendiente = useRef(false);
  async function enviar() {
    if (pendiente.current) return;
    pendiente.current = true;
    setEnviando(true);
    setError('');
    try {
      await useAppStore.getState().compartir(original.id);
      cerrar();
    } catch (e) {
      setError(mensajeDeError(e));
    } finally {
      pendiente.current = false;
      setEnviando(false);
    }
  }
  return (
    <PanelInferior
      cerrar={() => {
        if (!pendiente.current) cerrar();
      }}>
      <ThemedText type="subtitle" accessibilityRole="header">
        Compartir
      </ThemedText>
      <Pressable
        accessibilityRole="button"
        accessibilityHint="Abre el editor para agregar tu texto"
        disabled={enviando}
        style={({ pressed }) => [
          styles.fila,
          {
            borderBottomWidth: StyleSheet.hairlineWidth,
            borderBottomColor: c.border,
            backgroundColor: pressed ? c.backgroundElement : 'transparent',
          },
        ]}
        onPress={() => {
          cerrar();
          router.push({ pathname: '/citar', params: { id: original.id } });
        }}>
        <Icon nombre="editar" color={c.textSecondary} />
        <ThemedText type="defaultBold" style={styles.etiqueta}>
          Citar
        </ThemedText>
        <Icon nombre="siguiente" size={16} color={c.textSecondary} />
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityHint="Comparte la publicación sin agregar texto"
        accessibilityState={{ busy: enviando, disabled: enviando }}
        disabled={enviando}
        style={({ pressed }) => [
          styles.fila,
          { backgroundColor: pressed ? c.backgroundElement : 'transparent' },
        ]}
        onPress={enviar}>
        <Icon nombre="compartir" color={c.textSecondary} />
        <ThemedText type="defaultBold" style={styles.etiqueta}>
          Repostear
        </ThemedText>
        {enviando && <ActivityIndicator color={c.primary} />}
      </Pressable>
      {error ? (
        <ThemedText themeColor="danger" accessibilityRole="alert">
          {error}
        </ThemedText>
      ) : null}
    </PanelInferior>
  );
}

const styles = StyleSheet.create({
  fila: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.two,
  },
  etiqueta: { flex: 1 },
});
