import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useAppStore, useHidratado } from '@/store/app-store';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const esquema = useColorScheme() === 'dark' ? 'dark' : 'light';
  const hidratado = useHidratado();
  const registrado = useAppStore((s) => s.yo !== null);

  useEffect(() => {
    if (hidratado) SplashScreen.hideAsync();
  }, [hidratado]);

  // Hasta leer el perfil guardado no sabemos qué pantalla mostrar.
  if (!hidratado) return null;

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
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Protected guard={!registrado}>
          <Stack.Screen name="(auth)" />
        </Stack.Protected>
        <Stack.Protected guard={registrado}>
          <Stack.Screen name="(app)" />
        </Stack.Protected>
      </Stack>
    </ThemeProvider>
  );
}
