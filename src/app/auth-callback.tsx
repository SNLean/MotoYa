import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { canjearCodigo } from '@/lib/cuenta';
import { supabaseConfigurado } from '@/lib/supabase';

/**
 * A esta dirección vuelve la app después de Google o del enlace del mail de
 * confirmación, con un `code` de un solo uso que se cambia por la sesión.
 */
export default function AuthCallbackScreen() {
  const c = useTheme();
  const router = useRouter();
  const { code } = useLocalSearchParams<{ code?: string }>();
  const [fallo, setFallo] = useState(false);

  useEffect(() => {
    // En la web, Supabase ya lee el código de la dirección por su cuenta.
    if (!supabaseConfigurado || Platform.OS === 'web' || typeof code !== 'string') {
      router.replace('/');
      return;
    }
    canjearCodigo(code)
      .then(() => router.replace('/'))
      .catch(() => setFallo(true));
  }, [code, router]);

  return (
    <View style={[styles.centro, { backgroundColor: c.background }]}>
      {fallo ? (
        <>
          <ThemedText type="defaultBold" style={styles.texto}>
            No pudimos terminar el ingreso
          </ThemedText>
          <ThemedText themeColor="textSecondary" style={styles.texto}>
            Si venías del mail de confirmación, tu cuenta ya quedó confirmada: ingresá con tu mail y
            tu contraseña.
          </ThemedText>
          <Button titulo="Ir a ingresar" onPress={() => router.replace('/ingresar')} />
        </>
      ) : (
        <ActivityIndicator color={c.primary} size="large" />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  centro: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
    padding: Spacing.four,
  },
  texto: {
    textAlign: 'center',
  },
});
