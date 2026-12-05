import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { ErrorCuenta, ingresarConGoogle } from '@/lib/cuenta';

/**
 * "Continuar con Google". Sirve para entrar y para crear la cuenta: la primera
 * vez, después de Google se pide completar el perfil (DNI, teléfono y moto).
 */
export function BotonGoogle() {
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const continuar = async () => {
    setError(null);
    setCargando(true);
    try {
      await ingresarConGoogle();
    } catch (e) {
      setError(e instanceof ErrorCuenta ? e.message : 'No pudimos abrir Google. Probá de nuevo.');
    } finally {
      setCargando(false);
    }
  };

  return (
    <View style={styles.contenedor}>
      <Button
        titulo="Continuar con Google"
        variante="secundario"
        cargando={cargando}
        onPress={continuar}
      />
      {error ? (
        <ThemedText type="caption" themeColor="danger" accessibilityLiveRegion="polite">
          {error}
        </ThemedText>
      ) : null}
    </View>
  );
}

/** Línea con una "o" en el medio, entre dos formas de ingresar. */
export function SeparadorO() {
  const c = useTheme();
  return (
    <View style={styles.separador} accessibilityElementsHidden importantForAccessibility="no">
      <View style={[styles.linea, { backgroundColor: c.border }]} />
      <ThemedText type="small" themeColor="textSecondary">
        o
      </ThemedText>
      <View style={[styles.linea, { backgroundColor: c.border }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: {
    gap: Spacing.one,
  },
  separador: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  linea: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
  },
});
