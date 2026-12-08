import { Stack } from 'expo-router';

import { Fuentes } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export default function AuthLayout() {
  const c = useTheme();
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: c.card },
        headerTintColor: c.text,
        headerTitleStyle: { fontFamily: Fuentes.titulo, fontSize: 22 },
        headerBackTitleStyle: { fontFamily: Fuentes.regular },
        headerBackTitle: 'Volver',
        contentStyle: { backgroundColor: c.background },
      }}>
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="registro" options={{ title: 'Crear cuenta' }} />
      <Stack.Screen name="ingresar" options={{ title: 'Ingresar' }} />
      <Stack.Screen name="recuperar-contrasena" options={{ title: 'Recuperar contraseña' }} />
      <Stack.Screen
        name="confirmar-mail"
        options={{ title: 'Confirmá tu mail', headerBackVisible: false }}
      />
    </Stack>
  );
}
