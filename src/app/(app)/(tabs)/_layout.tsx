import { useRouter } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { Pressable, StyleSheet, type ColorValue } from 'react-native';

import { useEstiloBarra } from '@/components/boton-mapa';
import { ConfiguracionDePerfil } from '@/components/configuracion-de-perfil';
import { Logotipo } from '@/components/logotipo';
import { Campana } from '@/components/notificaciones';
import { Icon, type NombreIcono } from '@/components/ui/icon';
import { Fuentes, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** La beta oculta Viajes y Parejas, incluidos los enlaces profundos. */
const BETA = process.env.EXPO_PUBLIC_BETA === 'true';

/** Cinco lugares, todos iguales: la pestaña activa se marca solo con el color de la marca. */
function iconoTab(nombre: NombreIcono) {
  return function IconoTab({ color }: { color: ColorValue }) {
    return <Icon nombre={nombre} color={color} size={26} />;
  };
}

function LogotipoDelMuro() {
  return <Logotipo tamano={24} />;
}

/** Arriba a la izquierda del muro: crear una historia, una publicación o una ruta. */
function CrearDesdeElMuro() {
  const c = useTheme();
  const router = useRouter();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Crear"
      onPress={() => router.push('/crear')}
      style={[styles.accion, styles.crear]}>
      <Icon nombre="agregar" size={26} color={c.text} />
    </Pressable>
  );
}

export default function TabsLayout() {
  const c = useTheme();
  const tabBarStyle = useEstiloBarra();

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: c.primary,
        tabBarInactiveTintColor: c.textSecondary,
        tabBarStyle,
        tabBarLabelStyle: styles.etiqueta,
        headerStyle: { backgroundColor: c.background },
        headerTintColor: c.text,
        headerTitleStyle: styles.titulo,
        headerTitleAlign: 'left',
        headerShadowVisible: false,
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Inicio',
          headerTitle: LogotipoDelMuro,
          headerTitleAlign: 'center',
          headerLeft: () => <CrearDesdeElMuro />,
          headerRight: () => <Campana />,
          tabBarIcon: iconoTab('inicio'),
        }}
      />
      <Tabs.Screen
        name="market"
        options={{ title: 'Market', headerShown: false, tabBarIcon: iconoTab('market') }}
      />
      <Tabs.Screen
        name="mapa"
        options={{ title: 'Mapa', headerShown: false, tabBarIcon: iconoTab('mapa') }}
      />
      <Tabs.Screen
        name="chats"
        options={{
          title: 'Chats',
          headerShown: false,
          tabBarIcon: iconoTab('chats'),
        }}
      />
      <Tabs.Screen
        name="perfil"
        options={{
          title: 'Perfil',
          headerTitle: 'Mi perfil',
          headerRight: () => <ConfiguracionDePerfil />,
          tabBarIcon: iconoTab('perfil'),
        }}
      />
      {/* Viajes se abre desde el muro y desde el perfil; Parejas todavía no está disponible. */}
      <Tabs.Protected guard={!BETA}>
        <Tabs.Screen
          name="viajes"
          options={{ href: null, title: 'Viajes', headerTitle: 'Viajes y envíos' }}
        />
        <Tabs.Screen name="parejas" options={{ href: null, title: 'Parejas' }} />
      </Tabs.Protected>
    </Tabs>
  );
}

const styles = StyleSheet.create({
  etiqueta: {
    fontFamily: Fuentes.semibold,
    fontSize: 11,
  },
  titulo: {
    fontFamily: Fuentes.bold,
    fontSize: 22,
  },
  acciones: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: Spacing.two,
  },
  crear: { marginLeft: Spacing.two },
  accion: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
