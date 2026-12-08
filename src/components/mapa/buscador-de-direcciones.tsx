import { useState } from 'react';
import { ActivityIndicator, Platform, StyleSheet, TextInput, View } from 'react-native';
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
 * «¿Adónde vas?», en la hoja de abajo de la pestaña Mapa. Busca con el buscador
 * del propio teléfono (gratis), no con Google Places; hay que escribir calle,
 * número y ciudad. En la web no hay buscador: se elige el punto en el mapa.
 */
export function BuscadorDeDirecciones({ onEncontrada }: Props) {
  const c = useTheme();
  const [texto, setTexto] = useState('');
  const [buscando, setBuscando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (Platform.OS === 'web') {
    return (
      <View style={[styles.campo, { backgroundColor: c.backgroundElement }]}>
        <Icon nombre="buscar" color={c.textSecondary} size={20} />
        <ThemedText type="small" themeColor="textSecondary" style={styles.texto}>
          ¿Adónde vas? Hacé clic en el mapa para elegirlo.
        </ThemedText>
      </View>
    );
  }

  const buscar = async () => {
    if (!texto.trim() || buscando) return;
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
    <>
      <View style={[styles.campo, { backgroundColor: c.card, borderColor: c.borderStrong }]}>
        <Icon nombre="buscar" color={c.textSecondary} size={20} />
        <TextInput
          accessibilityLabel="¿Adónde vas?"
          accessibilityHint="Escribí calle, número y ciudad"
          placeholder="¿Adónde vas?"
          placeholderTextColor={c.textSecondary}
          value={texto}
          onChangeText={(nuevo) => {
            setTexto(nuevo);
            setError(null);
          }}
          onSubmitEditing={buscar}
          returnKeyType="search"
          autoCorrect={false}
          editable={!buscando}
          style={[styles.texto, styles.entrada, { color: c.text }]}
        />
        {buscando ? <ActivityIndicator color={c.primary} size="small" /> : null}
      </View>
      {error ? (
        <Animated.View entering={APARECE_ERROR}>
          <ThemedText type="caption" themeColor="danger" accessibilityLiveRegion="polite">
            {error}
          </ThemedText>
        </Animated.View>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  campo: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.pill,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  texto: {
    flex: 1,
  },
  entrada: {
    minHeight: 44,
    fontFamily: Fuentes.regular,
    fontSize: 16,
  },
});
