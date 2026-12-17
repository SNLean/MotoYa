import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { GestionDeCuenta } from '@/components/gestion-de-cuenta';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Colors, Fuentes, Spacing } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useViajeEnLaIsla } from '@/hooks/use-viaje-en-la-isla';
import { cerrarSesion } from '@/lib/cuenta';
import { reintentarSesion, seguirSesion, useSesion } from '@/lib/sesion';
import { supabaseConfigurado } from '@/lib/supabase';
import { useAppStore, useHidratado } from '@/store/app-store';

SplashScreen.preventAutoHideAsync();

/** Los cortes de Archivo que usa la app (ver docs/identidad-visual.md). */
const ARCHIVOS_DE_FUENTES = {
  [Fuentes.regular]: require('@/assets/fonts/Archivo-Regular.ttf'),
  [Fuentes.semibold]: require('@/assets/fonts/Archivo-SemiBold.ttf'),
  [Fuentes.bold]: require('@/assets/fonts/Archivo-Bold.ttf'),
  [Fuentes.marca]: require('@/assets/fonts/ArchivoSemiExpanded-Black.ttf'),
};

export default function RootLayout() {
  const esquema = useColorScheme() === 'dark' ? 'dark' : 'light';
  const hidratado = useHidratado();
  const registrado = useAppStore((s) => s.yo !== null);
  const sesion = useSesion((s) => s.estado);
  // Si las fuentes no cargan, la app sigue con la letra del sistema: nunca se traba.
  const [fuentesCargadas, errorDeFuentes] = useFonts(ARCHIVOS_DE_FUENTES);
  // El viaje que estás llevando, en la isla dinámica del iPhone (solo con la app propia).
  useViajeEnLaIsla();

  // Recién con el perfil guardado ya leído se empieza a seguir la sesión de Supabase.
  useEffect(() => {
    if (hidratado) return seguirSesion();
  }, [hidratado]);

  const listo =
    hidratado &&
    (fuentesCargadas || errorDeFuentes !== null) &&
    (!supabaseConfigurado || sesion.tipo !== 'cargando');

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
  // Cada sesión nueva confirma el ingreso con el código que llega por mail.
  const verificarCodigo = supabaseConfigurado && sesion.tipo === 'verificar-codigo';
  // Adónde va quien queda en una pantalla que ya no le toca. Sin esto, Expo
  // Router elige la primera pantalla libre por largo del nombre: `auth-callback`,
  // que vuelve a mandar a "/" y se repite sin fin. Para entrar a la app o volver
  // a la bienvenida alcanza con lo que elige Expo Router (el grupo que queda libre).
  const destino = nuevaContrasena
    ? '/nueva-contrasena'
    : verificarCodigo
      ? '/verificar-codigo'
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
    // Cada corte se carga con su propio nombre de familia.
    fonts: {
      regular: { fontFamily: Fuentes.regular, fontWeight: '400' as const },
      medium: { fontFamily: Fuentes.semibold, fontWeight: '400' as const },
      bold: { fontFamily: Fuentes.bold, fontWeight: '400' as const },
      heavy: { fontFamily: Fuentes.bold, fontWeight: '400' as const },
    },
  };

  return (
    // Los gestos de react-native-gesture-handler (la hoja del mapa) solo andan adentro de esto.
    <GestureHandlerRootView style={styles.raiz}>
      <ThemeProvider value={temaNavegacion}>
        <StatusBar style={esquema === 'dark' ? 'light' : 'dark'} />
        {sesion.tipo === 'desactivada' ? (
          <GestionDeCuenta key={sesion.email} email={sesion.email} limite={sesion.limite} />
        ) : sesion.tipo === 'error' ? (
          <ErrorDeSesion mensaje={sesion.mensaje} fondo={c.background} />
        ) : (
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Protected
              guard={!enApp && !completarPerfil && !nuevaContrasena && !verificarCodigo}
              redirectTo={destino}>
              <Stack.Screen name="(auth)" />
            </Stack.Protected>
            <Stack.Protected guard={completarPerfil} redirectTo={destino}>
              <Stack.Screen name="completar-perfil" />
            </Stack.Protected>
            <Stack.Protected guard={nuevaContrasena} redirectTo={destino}>
              <Stack.Screen name="nueva-contrasena" />
            </Stack.Protected>
            <Stack.Protected guard={verificarCodigo} redirectTo={destino}>
              <Stack.Screen name="verificar-codigo" />
            </Stack.Protected>
            <Stack.Protected guard={enApp} redirectTo={destino}>
              <Stack.Screen name="(app)" />
            </Stack.Protected>
            <Stack.Screen name="auth-callback" />
          </Stack>
        )}
      </ThemeProvider>
    </GestureHandlerRootView>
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
  raiz: {
    flex: 1,
  },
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
