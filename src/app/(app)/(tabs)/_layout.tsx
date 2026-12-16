import { Tabs } from 'expo-router/js-tabs';
import { StyleSheet, View, type ColorValue } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BotonMapa } from '@/components/boton-mapa';
import { ConfiguracionDePerfil } from '@/components/configuracion-de-perfil';
import { Logotipo } from '@/components/logotipo';
import { Icon, type NombreIcono } from '@/components/ui/icon';
import { Fuentes, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAppStore } from '@/store/app-store';

/** La pestaña activa lleva el ícono sobre una píldora lima, como un cartel. */
function iconoTab(nombre: NombreIcono) {
  return function IconoTab({ color, focused }: { color: ColorValue; focused: boolean }) {
    return <IconoDePestana nombre={nombre} color={color} activa={focused} />;
  };
}

function IconoDePestana({
  nombre,
  color,
  activa,
}: {
  nombre: NombreIcono;
  color: ColorValue;
  activa: boolean;
}) {
  const c = useTheme();
  return (
    <View style={[styles.pildora, activa && { backgroundColor: c.accent }]}>
      <Icon nombre={nombre} color={activa ? c.onAccent : color} size={22} />
    </View>
  );
}

function LogotipoDelMuro() {
  return <Logotipo tamano={24} />;
}

export default function TabsLayout() {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const miId = useAppStore((s) => s.yo?.id);
  const solicitudesRecibidas = useAppStore(
    (s) => s.solicitudes.filter((x) => x.paraId === miId).length,
  );

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: c.text,
        tabBarInactiveTintColor: c.textSecondary,
        // Más alta que la de serie: la píldora de la pestaña activa ocupa más que el ícono solo.
        tabBarStyle: {
          backgroundColor: c.card,
          borderTopColor: c.border,
          height: 64 + insets.bottom,
          paddingTop: Spacing.one,
        },
        tabBarLabelStyle: styles.etiqueta,
        headerStyle: { backgroundColor: c.card },
        headerTintColor: c.text,
        headerTitleStyle: styles.titulo,
        headerShadowVisible: false,
      }}>
      <Tabs.Screen
        name="index"
        options={{ title: 'Inicio', headerTitle: LogotipoDelMuro, tabBarIcon: iconoTab('inicio') }}
      />
      <Tabs.Screen name="market" options={{ title: 'Market', headerShown: false, tabBarIcon: iconoTab('market') }} />
      <Tabs.Screen
        name="parejas"
        options={{
          title: 'Parejas',
          tabBarIcon: iconoTab('amigos'),
          tabBarButton: ({ children, style }) => (
            <View
              accessible
              accessibilityLabel="Parejas, próximamente"
              accessibilityRole="tab"
              accessibilityState={{ disabled: true }}
              style={[style, { paddingHorizontal: 0 }]}>
              {children}
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="mapa"
        options={{
          title: 'Mapa',
          tabBarButton: BotonMapa,
        }}
      />
      <Tabs.Screen
        name="viajes"
        options={{ title: 'Viajes', headerTitle: 'Viajes y envíos', tabBarIcon: iconoTab('moto') }}
      />
      <Tabs.Screen
        name="chats"
        options={{
          title: 'Chats',
          tabBarIcon: iconoTab('chats'),
          tabBarBadge: solicitudesRecibidas || undefined,
          tabBarBadgeStyle: { backgroundColor: c.primary, color: c.onPrimary },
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
    </Tabs>
  );
}

const styles = StyleSheet.create({
  pildora: {
    width: 50,
    height: 30,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  etiqueta: {
    fontFamily: Fuentes.semibold,
    fontSize: 12,
  },
  titulo: {
    fontFamily: Fuentes.bold,
    fontSize: 22,
  },
});
