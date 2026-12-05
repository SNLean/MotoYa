import { Tabs } from 'expo-router/js-tabs';
import type { ColorValue } from 'react-native';

import { Icon, type NombreIcono } from '@/components/ui/icon';
import { useTheme } from '@/hooks/use-theme';
import { useAppStore } from '@/store/app-store';

function iconoTab(nombre: NombreIcono) {
  return function IconoTab({ color, size }: { color: ColorValue; size: number }) {
    return <Icon nombre={nombre} color={color} size={size} />;
  };
}

export default function TabsLayout() {
  const c = useTheme();
  const miId = useAppStore((s) => s.yo?.id);
  const solicitudesRecibidas = useAppStore(
    (s) => s.solicitudes.filter((x) => x.paraId === miId).length,
  );

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: c.primary,
        tabBarInactiveTintColor: c.textSecondary,
        tabBarStyle: { backgroundColor: c.card, borderTopColor: c.border },
        headerStyle: { backgroundColor: c.card },
        headerTintColor: c.text,
        headerShadowVisible: false,
      }}>
      <Tabs.Screen
        name="index"
        options={{ title: 'Inicio', headerTitle: 'MotoYa', tabBarIcon: iconoTab('inicio') }}
      />
      <Tabs.Screen name="market" options={{ title: 'Market', tabBarIcon: iconoTab('market') }} />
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
        options={{ title: 'Perfil', headerTitle: 'Mi perfil', tabBarIcon: iconoTab('perfil') }}
      />
    </Tabs>
  );
}
