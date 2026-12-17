import { Link, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, View } from 'react-native';
import { TextoAviso, useNotificaciones } from '@/components/notificaciones';
import { ThemedText } from '@/components/themed-text';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { useTheme } from '@/hooks/use-theme';
import { tiempoRelativo } from '@/lib/formato';
import { conAviso } from '@/lib/avisos';
import { supabase } from '@/lib/supabase';
import { useAppStore, usePerfil } from '@/store/app-store';
import type { Id } from '@/types/models';

export default function Bandeja() {
  const c = useTheme();
  const { lista, actualizar, error, abrir } = useNotificaciones();
  const [cargando, setCargando] = useState(false);
  const miId = useAppStore((s) => s.yo?.id);
  const todas = useAppStore((s) => s.solicitudes);
  const solicitudes = todas.filter((s) => s.paraId === miId);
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
        <>
          {error ? (
            <Pressable accessibilityRole="button" onPress={actualizar}>
              <ThemedText>No pudimos actualizar. Tocá para reintentar.</ThemedText>
            </Pressable>
          ) : null}
          {solicitudes.length ? (
            <View style={{ paddingBottom: 8 }}>
              <ThemedText type="smallBold" themeColor="textSecondary" accessibilityRole="header">
                Solicitudes de amistad
              </ThemedText>
              {solicitudes.map((s) => (
                <Solicitud key={s.id} id={s.id} de={s.deId} />
              ))}
            </View>
          ) : null}
        </>
      }
      ListEmptyComponent={
        error || solicitudes.length ? undefined : lista || !supabase ? (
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

/** Una solicitud de amistad recibida: se responde acá mismo, sin ir a Chats. */
function Solicitud({ id, de }: { id: Id; de: Id }) {
  const c = useTheme();
  const persona = usePerfil(de);
  const aceptar = conAviso(useAppStore((s) => s.aceptarSolicitud));
  const eliminar = conAviso(useAppStore((s) => s.eliminarSolicitud));
  if (!persona) return null;
  return (
    <View style={{ gap: 12, paddingVertical: 16, borderBottomWidth: 1, borderColor: c.border }}>
      <Link href={{ pathname: '/usuario/[id]', params: { id: de } }} asChild>
        <Pressable
          accessibilityRole="link"
          style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 }}>
          <Avatar persona={persona} size={48} />
          <ThemedText style={{ flex: 1 }}>
            <ThemedText type="defaultBold">{persona.nombreCompleto}</ThemedText> quiere ser tu
            amigo.
          </ThemedText>
        </Pressable>
      </Link>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Button titulo="Confirmar" compacto onPress={() => aceptar(id)} style={{ flex: 1 }} />
        <Button
          titulo="Eliminar"
          variante="secundario"
          compacto
          onPress={() => eliminar(id)}
          style={{ flex: 1 }}
        />
      </View>
    </View>
  );
}
