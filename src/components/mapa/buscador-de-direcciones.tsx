import { useEffect, useEffectEvent, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { Icon } from '@/components/ui/icon';
import { APARECE, APARECE_ERROR, DESAPARECE } from '@/constants/movimiento';
import { Fuentes, Radius, Spacing } from '@/constants/theme';
import { usePresion } from '@/hooks/use-presion';
import { useTheme } from '@/hooks/use-theme';
import { buscarDireccion } from '@/lib/direcciones';
import type { Coordenada } from '@/lib/paradas';

/**
 * «¿Adónde vas?», en la hoja de abajo de la pestaña Mapa. En el teléfono parece
 * un campo, pero es un botón: abre el buscador arriba de todo, donde el teclado
 * no lo tapa. En la web no hay buscador: se elige el punto en el mapa.
 */
export function CampoAdondeVas({ onAbrir }: { onAbrir: () => void }) {
  const c = useTheme();
  const presion = usePresion();

  if (Platform.OS === 'web') {
    return (
      <View style={[styles.campo, { backgroundColor: c.backgroundElement }]}>
        <Icon nombre="buscar" color={c.textSecondary} size={20} />
        <ThemedText type="small" themeColor="textSecondary" style={styles.lleno}>
          ¿Adónde vas? Hacé clic en el mapa para elegirlo.
        </ThemedText>
      </View>
    );
  }

  return (
    <Animated.View style={presion.estilo}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="¿Adónde vas?"
        accessibilityHint="Abre el buscador de direcciones"
        onPress={onAbrir}
        onPressIn={presion.alApretar}
        onPressOut={presion.alSoltar}
        style={[styles.campo, { backgroundColor: c.card, borderColor: c.borderStrong }]}>
        <Icon nombre="buscar" color={c.textSecondary} size={20} />
        <ThemedText themeColor="textSecondary" style={styles.lleno}>
          ¿Adónde vas?
        </ThemedText>
      </Pressable>
    </Animated.View>
  );
}

type Props = {
  onEncontrada: (nombre: string, coordenada: Coordenada) => void;
  /** La flecha, «Elegir en el mapa» o, en Android, el botón de volver. */
  onCerrar: () => void;
};

/**
 * El buscador de direcciones, en toda la pantalla y con el campo arriba, como
 * en las apps de navegación. Busca con el buscador del propio teléfono
 * (gratis), no con Google Places; hay que escribir calle, número y ciudad. Lo
 * que escribís no se guarda: se pierde al cerrarlo.
 */
export function BuscadorDeDirecciones({ onEncontrada, onCerrar }: Props) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const [texto, setTexto] = useState('');
  const [buscando, setBuscando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // En Android, el botón de volver cierra el buscador, no la app.
  const alVolver = useEffectEvent(() => {
    onCerrar();
    return true;
  });
  useEffect(() => {
    const suscripcion = BackHandler.addEventListener('hardwareBackPress', alVolver);
    return () => suscripcion.remove();
  }, []);

  const buscar = async () => {
    if (!texto.trim() || buscando) return;
    setBuscando(true);
    setError(null);
    try {
      const coordenada = await buscarDireccion(texto);
      if (coordenada) {
        onEncontrada(texto.trim(), coordenada);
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
    <Animated.View
      entering={APARECE}
      exiting={DESAPARECE}
      accessibilityViewIsModal
      style={[
        styles.pantalla,
        { backgroundColor: c.background, paddingTop: insets.top + Spacing.two },
      ]}>
      <View style={[styles.campo, { backgroundColor: c.card, borderColor: c.borderStrong }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Volver al mapa"
          onPress={onCerrar}
          hitSlop={Spacing.two}
          style={styles.volver}>
          <Icon nombre="atras" color={c.text} size={22} />
        </Pressable>
        <TextInput
          autoFocus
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
          style={[styles.lleno, styles.entrada, { color: c.text }]}
        />
        {buscando ? <ActivityIndicator color={c.primary} size="small" /> : null}
      </View>

      {error ? (
        <Animated.View entering={APARECE_ERROR}>
          <ThemedText type="small" themeColor="danger" accessibilityLiveRegion="polite">
            {error}
          </ThemedText>
        </Animated.View>
      ) : (
        <ThemedText type="small" themeColor="textSecondary">
          Escribí calle, número y ciudad.
        </ThemedText>
      )}

      <Pressable
        accessibilityRole="button"
        accessibilityHint="Vuelve al mapa para mantener apretado el punto adonde vas"
        onPress={onCerrar}
        style={({ pressed }) => [
          styles.fila,
          { borderColor: c.border },
          pressed && { backgroundColor: c.backgroundElement },
        ]}>
        <View style={[styles.iconoFila, { backgroundColor: c.primarySoft }]}>
          <Icon nombre="mapa" color={c.onPrimarySoft} size={20} />
        </View>
        <View style={styles.lleno}>
          <ThemedText type="defaultBold">Elegir en el mapa</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Mantené apretado el punto adonde vas.
          </ThemedText>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  pantalla: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: Spacing.three,
    gap: Spacing.three,
  },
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
  volver: {
    width: 32,
    height: 44,
    marginLeft: -Spacing.two,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lleno: {
    flex: 1,
  },
  entrada: {
    minHeight: 44,
    fontFamily: Fuentes.regular,
    fontSize: 16,
  },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingVertical: Spacing.three,
    borderBottomWidth: 1,
  },
  iconoFila: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
