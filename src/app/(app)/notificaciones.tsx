import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, View } from 'react-native';
import { TextoAviso, useNotificaciones } from '@/components/notificaciones';
import { ThemedText } from '@/components/themed-text';
import { Icon } from '@/components/ui/icon';
import { useTheme } from '@/hooks/use-theme';
import { tiempoRelativo } from '@/lib/formato';
import { supabase } from '@/lib/supabase';

export default function Bandeja() {
  const c = useTheme();
  const { lista, actualizar, error, abrir } = useNotificaciones();
  const [cargando, setCargando] = useState(false);
  useFocusEffect(
    useCallback(() => {
      void actualizar();
    }, [actualizar]),
  );
  return (
    <FlatList
      data={lista ?? []}
      keyExtractor={(a) => a.id}
      refreshing={cargando}
      onRefresh={async () => {
        setCargando(true);
        try {
          await actualizar();
        } finally {
          setCargando(false);
        }
      }}
      contentContainerStyle={{ padding: 16 }}
      ListHeaderComponent={
        error ? (
          <Pressable accessibilityRole="button" onPress={actualizar}>
            <ThemedText>No pudimos actualizar. Tocá para reintentar.</ThemedText>
          </Pressable>
        ) : undefined
      }
      ListEmptyComponent={
        error ? undefined : lista || !supabase ? (
          <ThemedText themeColor="textSecondary">Todavía no recibiste notificaciones.</ThemedText>
        ) : (
          <ActivityIndicator />
        )
      }
      renderItem={({ item }) => (
        <Pressable
          accessibilityRole="button"
          accessibilityHint="Abrir publicación"
          onPress={() => abrir(item)}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 14,
            paddingVertical: 16,
            borderBottomWidth: 1,
            borderColor: c.border,
          }}>
          <Icon
            nombre={
              item.tipo === 'like'
                ? 'meGustaActivo'
                : item.tipo === 'comentario'
                  ? 'comentar'
                  : 'compartir'
            }
            color={c.text}
            size={22}
          />
          <View style={{ flex: 1, gap: 4 }}>
            <View style={{ flexDirection: 'row' }}>
              <TextoAviso aviso={item} />
            </View>
            <ThemedText type="caption" themeColor="textSecondary">
              {tiempoRelativo(item.creada)}
              {item.leida ? '' : ' · Sin leer'}
            </ThemedText>
          </View>
          {!item.leida && (
            <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: c.primary }} />
          )}
        </Pressable>
      )}
    />
  );
}
