import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Colors, Spacing } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { cerrarSesion } from '@/lib/cuenta';
import { reintentarSesion, seguirSesion, useSesion } from '@/lib/sesion';
import { supabaseConfigurado } from '@/lib/supabase';
import { useAppStore, useHidratado } from '@/store/app-store';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const esquema = useColorScheme() === 'dark' ? 'dark' : 'light';
  const hidratado = useHidratado();
  const registrado = useAppStore((s) => s.yo !== null);
  const sesion = useSesion((s) => s.estado);

  // Recién con el perfil guardado ya leído se empieza a seguir la sesión de Supabase.
  useEffect(() => {
    if (hidratado) return seguirSesion();
  }, [hidratado]);

  const listo = hidratado && (!supabaseConfigurado || sesion.tipo !== 'cargando');

  useEffect(() => {
    if (listo) SplashScreen.hideAsync();
  }, [listo]);

  // Hasta saber si hay sesión no sabemos qué pantalla mostrar.
  if (!listo) return null;

  // Sin Supabase (modo de prueba) alcanza con tener el perfil en el teléfono.
  const enApp = registrado && (!supabaseConfigurado || sesion.tipo === 'lista');
  const completarPerfil = supabaseConfigurado && sesion.tipo === 'completar-perfil';
  // Después del enlace de "¿Olvidaste tu contraseña?" solo se puede elegir la nueva.
  const nuevaContrasena = supabaseConfigurado && sesion.tipo === 'nueva-contrasena';
  // Adónde va quien queda en una pantalla que ya no le toca. Sin esto, Expo
  // Router elige la primera pantalla libre por largo del nombre: `auth-callback`,
  // que vuelve a mandar a "/" y se repite sin fin. Para entrar a la app o volver
  // a la bienvenida alcanza con lo que elige Expo Router (el grupo que queda libre).
  const destino = nuevaContrasena
    ? '/nueva-contrasena'
    : completarPerfil
      ? '/completar-perfil'
      : undefined;

  const base = esquema === 'dark' ? DarkTheme : DefaultTheme;
  const c = Colors[esquema];
  const temaNavegacion = {
    ...base,
    colors: {
      ...base.colors,
      primary: c.primary,
      background: c.background,
      card: c.card,
      text: c.text,
      border: c.border,
    },
  };

  return (
    <ThemeProvider value={temaNavegacion}>
      <StatusBar style={esquema === 'dark' ? 'light' : 'dark'} />
      {sesion.tipo === 'error' ? (
        <ErrorDeSesion mensaje={sesion.mensaje} fondo={c.background} />
      ) : (
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Protected
            guard={!enApp && !completarPerfil && !nuevaContrasena}
            redirectTo={destino}>
            <Stack.Screen name="(auth)" />
          </Stack.Protected>
          <Stack.Protected guard={completarPerfil} redirectTo={destino}>
            <Stack.Screen name="completar-perfil" />
          </Stack.Protected>
          <Stack.Protected guard={nuevaContrasena} redirectTo={destino}>
            <Stack.Screen name="nueva-contrasena" />
          </Stack.Protected>
          <Stack.Protected guard={enApp} redirectTo={destino}>
            <Stack.Screen name="(app)" />
          </Stack.Protected>
          <Stack.Screen name="auth-callback" />
        </Stack>
      )}
    </ThemeProvider>
  );
}

/** Hay sesión pero no se pudo cargar el perfil (por ejemplo, sin conexión). */
function ErrorDeSesion({ mensaje, fondo }: { mensaje: string; fondo: string }) {
  return (
    <View style={[styles.error, { backgroundColor: fondo }]}>
      <EmptyState icono="perfil" titulo="No pudimos entrar" descripcion={mensaje} />
      <View style={styles.botones}>
        <Button titulo="Reintentar" onPress={() => void reintentarSesion()} />
        <Button titulo="Cerrar sesión" variante="texto" onPress={() => void cerrarSesion()} />
        <ThemedText type="caption" themeColor="textSecondary" style={styles.centrado}>
          Tu cuenta sigue guardada: podés volver a entrar cuando tengas conexión.
        </ThemedText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  error: {
    flex: 1,
    justifyContent: 'center',
    padding: Spacing.four,
  },
  botones: {
    gap: Spacing.two,
  },
  centrado: {
    textAlign: 'center',
  },
});
