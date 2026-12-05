import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { canjearCodigo, type TipoDeRegreso } from '@/lib/cuenta';
import { useSesion } from '@/lib/sesion';
import { supabaseConfigurado } from '@/lib/supabase';

/**
 * A esta dirección vuelve la app después de Google o de un enlace del mail
 * (confirmar la cuenta o recuperar la contraseña), con un `code` de un solo uso
 * que se cambia por la sesión. El enlace para recuperar la contraseña trae
 * además `tipo=recuperar` (ver `direccionDeRegreso`).
 */
export default function AuthCallbackScreen() {
  const c = useTheme();
  const router = useRouter();
  const { code, tipo } = useLocalSearchParams<{ code?: string; tipo?: TipoDeRegreso }>();
  const recuperacion = tipo === 'recuperar';
  const estadoSesion = useSesion((s) => s.estado.tipo);
  // Hay casos en que ya se sabe que el enlace de recuperación no sirvió: en la
  // web Supabase canjea el código al arrancar y, si anduvo, la sesión queda
  // esperando la contraseña nueva (ver `sesion.ts`); si el enlace venció,
  // Supabase vuelve sin código.
  const enlaceRoto =
    supabaseConfigurado &&
    recuperacion &&
    (Platform.OS === 'web' ? estadoSesion !== 'nueva-contrasena' : typeof code !== 'string');
  const [falloAlCanjear, setFalloAlCanjear] = useState(false);
  const fallo = enlaceRoto || falloAlCanjear;

  useEffect(() => {
    if (enlaceRoto) return;
    // En la web, Supabase ya leyó el código de la dirección por su cuenta.
    if (!supabaseConfigurado || Platform.OS === 'web' || typeof code !== 'string') {
      router.replace('/');
      return;
    }
    // Al canjear el código del enlace de recuperación, Supabase avisa
    // `PASSWORD_RECOVERY` y `sesion.ts` pasa a la pantalla de contraseña nueva.
    canjearCodigo(code)
      .then(() => router.replace('/'))
      .catch(() => setFalloAlCanjear(true));
  }, [code, enlaceRoto, router]);

  return (
    <View style={[styles.centro, { backgroundColor: c.background }]}>
      {!fallo ? (
        <ActivityIndicator color={c.primary} size="large" />
      ) : recuperacion ? (
        <>
          <ThemedText type="defaultBold" style={styles.texto}>
            No pudimos abrir el enlace
          </ThemedText>
          <ThemedText themeColor="textSecondary" style={styles.texto}>
            Puede que haya vencido, que ya lo hayas usado o que lo hayas abierto en otro
            dispositivo. Pedí uno nuevo y abrilo en el mismo dispositivo donde lo pediste.
          </ThemedText>
          <Button
            titulo="Pedir otro enlace"
            onPress={() => router.replace('/recuperar-contrasena')}
          />
        </>
      ) : (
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
