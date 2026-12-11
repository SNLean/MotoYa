import { Stack } from 'expo-router';
import { View } from 'react-native';

import { AvisoDeError } from '@/components/aviso-de-error';

import { Fuentes } from '@/constants/theme';
import { useCargaDeLaComunidad } from '@/hooks/use-carga-de-la-comunidad';
import { useLimpiezaDeVendidos } from '@/hooks/use-limpieza-de-vendidos';
import { useTheme } from '@/hooks/use-theme';

export default function AppLayout() {
  const c = useTheme();
  useCargaDeLaComunidad();
  useLimpiezaDeVendidos();
  return (
    <View style={{ flex: 1 }}>
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: c.card },
          headerTintColor: c.text,
          headerTitleStyle: { fontFamily: Fuentes.bold, fontSize: 22 },
          headerBackTitleStyle: { fontFamily: Fuentes.regular },
          headerBackTitle: 'Volver',
          contentStyle: { backgroundColor: c.background },
        }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="publicacion/[id]" options={{ title: 'Publicación' }} />
        <Stack.Screen name="citar" options={{ title: 'Crear publicación' }} />
        <Stack.Screen name="guardados" options={{ title: 'Guardados' }} />
        <Stack.Screen
          name="configuracion"
          options={{ title: 'Configuración y actividad', headerTitleAlign: 'center' }}
        />
        <Stack.Screen
          name="enviar-publicacion"
          options={{
            title: 'Enviar por privado',
            headerShown: false,
            presentation: 'formSheet',
            sheetAllowedDetents: [0.6, 1],
            sheetGrabberVisible: true,
            sheetCornerRadius: 28,
            contentStyle: { backgroundColor: c.card },
          }}
        />
        <Stack.Screen name="usuario/[id]" options={{ title: 'Perfil' }} />
        <Stack.Screen name="articulo/[id]" options={{ title: 'Artículo' }} />
        <Stack.Screen name="chat/[id]" options={{ title: 'Chat' }} />
        <Stack.Screen name="vender" options={{ title: 'Vender algo', presentation: 'modal' }} />
        <Stack.Screen
          name="nuevo-grupo"
          options={{ title: 'Nuevo grupo', presentation: 'modal' }}
        />
        <Stack.Screen name="editar-moto" options={{ title: 'Mi moto', presentation: 'modal' }} />
      </Stack>
      <AvisoDeError />
    </View>
  );
}
