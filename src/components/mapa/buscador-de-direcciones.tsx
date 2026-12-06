import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, TextInput, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { ThemedText } from '@/components/themed-text';
import { Icon } from '@/components/ui/icon';
import { APARECE_ERROR } from '@/constants/movimiento';
import { Fuentes, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { buscarDireccion } from '@/lib/direcciones';
import type { Coordenada } from '@/lib/paradas';

type Props = {
  onEncontrada: (nombre: string, coordenada: Coordenada) => void;
};

/**
 * Buscador de direcciones de la pestaña Mapa, solo en el teléfono: usa el buscador
 * del propio sistema (gratis), no Google Places. Hay que escribir calle, número y ciudad.
 */
export function BuscadorDeDirecciones({ onEncontrada }: Props) {
  const c = useTheme();
  const [texto, setTexto] = useState('');
  const [buscando, setBuscando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const vacio = !texto.trim();

  const buscar = async () => {
    if (vacio || buscando) return;
    setBuscando(true);
    setError(null);
    try {
      const coordenada = await buscarDireccion(texto);
      if (coordenada) {
        onEncontrada(texto.trim(), coordenada);
        setTexto('');
      } else {
        setError('No encontramos esa dirección. Probá con calle, número y ciudad.');
      }
    } catch {
      setError('No pudimos buscar la dirección. Revisá la conexión y probá de nuevo.');
    } finally {
      setBuscando(false);
    }
  };

  return (
    <View style={[styles.tarjeta, { backgroundColor: c.card, borderColor: c.border }]}>
      <View style={styles.fila}>
        <TextInput
          accessibilityLabel="Buscá una dirección"
          placeholder="Buscá una dirección"
          placeholderTextColor={c.textSecondary}
          value={texto}
          onChangeText={(nuevo) => {
            setTexto(nuevo);
            setError(null);
          }}
          onSubmitEditing={buscar}
          returnKeyType="search"
          autoCorrect={false}
          style={[
            styles.input,
            { color: c.text, backgroundColor: c.card, borderColor: c.borderStrong },
          ]}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Buscar"
          accessibilityState={{ disabled: vacio, busy: buscando }}
          disabled={vacio || buscando}
          onPress={buscar}
          style={[styles.boton, { backgroundColor: c.primary }, vacio && styles.deshabilitado]}>
          {buscando ? (
            <ActivityIndicator color={c.onPrimary} size="small" />
          ) : (
            <Icon nombre="buscar" color={c.onPrimary} size={20} />
          )}
        </Pressable>
      </View>
      {error ? (
        <Animated.View entering={APARECE_ERROR}>
          <ThemedText type="caption" themeColor="danger" accessibilityLiveRegion="polite">
            {error}
          </ThemedText>
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  tarjeta: {
    borderWidth: 1,
    borderRadius: Radius.medium,
    padding: Spacing.two,
    gap: Spacing.one,
  },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  input: {
    flex: 1,
    minHeight: 44,
    borderWidth: 1.5,
    borderRadius: Radius.medium,
    paddingHorizontal: Spacing.three,
    fontFamily: Fuentes.regular,
    fontSize: 16,
  },
  boton: {
    width: 44,
    height: 44,
    borderRadius: Radius.medium,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deshabilitado: {
    opacity: 0.45,
  },
});
