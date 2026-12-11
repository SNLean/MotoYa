import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useRef } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';

import { MessageBar } from '@/components/message-bar';
import { ThemedText } from '@/components/themed-text';
import { EmptyState } from '@/components/ui/empty-state';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { primerNombre, tiempoRelativo } from '@/lib/formato';
import { publicacionEnMensaje } from '@/lib/enlace-publicacion';
import { cargarFaltantes } from '@/lib/datos/publicaciones';
import { conAviso } from '@/lib/avisos';
import { supabaseConfigurado } from '@/lib/supabase';
import { useAppStore, usePerfil } from '@/store/app-store';
import type { Mensaje } from '@/types/models';

export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const c = useTheme();
  const lista = useRef<FlatList<Mensaje>>(null);
  const chat = useAppStore((s) => s.chats.find((x) => x.id === id));
  const miId = useAppStore((s) => s.yo?.id);
  const enviarMensaje = useAppStore((s) => s.enviarMensaje);
  const otro = usePerfil(
    chat?.tipo === 'directo' ? chat.miembros.find((m) => m !== miId) : undefined,
  );

  if (!chat) return <EmptyState icono="chats" titulo="Este chat no existe" />;

  const titulo =
    chat.tipo === 'grupo' ? (chat.nombre ?? 'Grupo') : otro ? otro.nombreCompleto : 'Chat';

  return (
    <KeyboardAvoidingView
      style={[styles.flex, { backgroundColor: c.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 100 : 0}>
      <Stack.Screen options={{ title: titulo }} />
      <FlatList
        ref={lista}
        data={chat.mensajes}
        keyExtractor={(m) => m.id}
        renderItem={({ item, index }) => (
          <Burbuja
            mensaje={item}
            esMio={item.autorId === miId}
            mostrarAutor={
              chat.tipo === 'grupo' && chat.mensajes[index - 1]?.autorId !== item.autorId
            }
          />
        )}
        contentContainerStyle={styles.lista}
        onContentSizeChange={() => lista.current?.scrollToEnd({ animated: false })}
        ListHeaderComponent={
          chat.tipo === 'grupo' ? (
            <ThemedText type="caption" themeColor="textSecondary" style={styles.centrado}>
              Grupo de {chat.miembros.length} integrantes
            </ThemedText>
          ) : undefined
        }
        ListEmptyComponent={
          <ThemedText themeColor="textSecondary" style={styles.centrado}>
            Escribí el primer mensaje.
          </ThemedText>
        }
      />
      <MessageBar
        placeholder="Escribí un mensaje…"
        onEnviar={(texto) => enviarMensaje(chat.id, texto)}
      />
    </KeyboardAvoidingView>
  );
}

function Burbuja({
  mensaje,
  esMio,
  mostrarAutor,
}: {
  mensaje: Mensaje;
  esMio: boolean;
  mostrarAutor: boolean;
}) {
  const c = useTheme();
  const autor = usePerfil(mensaje.autorId);
  const publicacionId = publicacionEnMensaje(mensaje.texto);
  const router = useRouter();
  async function abrirPublicacion() {
    if (!publicacionId) return;
    const inicio = useAppStore.getState();
    if (supabaseConfigurado && !inicio.publicaciones.some((p) => p.id === publicacionId)) {
      const nuevas = await cargarFaltantes([publicacionId], inicio.publicaciones);
      const originales = await cargarFaltantes(nuevas.flatMap((p) => p.repostDe ? [p.repostDe] : []), inicio.publicaciones);
      const actual = useAppStore.getState();
      if (actual.yo?.id !== inicio.yo?.id) return;
      const presentes = new Set(actual.publicaciones.map((p) => p.id));
      actual.recibirPublicaciones([...actual.publicaciones, ...[...nuevas, ...originales].filter((p) => !presentes.has(p.id))]);
    }
    router.push({ pathname: '/publicacion/[id]', params: { id: publicacionId } });
  }

  return (
    <View style={[styles.fila, esMio ? styles.derecha : styles.izquierda]}>
      <View
        style={[
          styles.burbuja,
          esMio
            ? { backgroundColor: c.primary, borderBottomRightRadius: Radius.small / 2 }
            : {
                backgroundColor: c.card,
                borderColor: c.border,
                borderWidth: 1,
                borderBottomLeftRadius: Radius.small / 2,
              },
        ]}>
        {mostrarAutor && !esMio && autor ? (
          <ThemedText type="caption" themeColor="primary">
            {primerNombre(autor)}
          </ThemedText>
        ) : null}
        {publicacionId ? (
            <ThemedText accessibilityRole="link" onPress={conAviso(abrirPublicacion)} style={{ color: esMio ? c.onPrimary : c.primary, textDecorationLine: 'underline' }}>
              Ver publicación compartida
            </ThemedText>
        ) : <ThemedText style={esMio ? { color: c.onPrimary } : undefined}>{mensaje.texto}</ThemedText>}
        <ThemedText
          type="caption"
          style={[styles.hora, { color: esMio ? c.onPrimary : c.textSecondary }]}>
          {tiempoRelativo(mensaje.enviadoEn)}
        </ThemedText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  lista: {
    padding: Spacing.three,
    gap: Spacing.two,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  centrado: {
    textAlign: 'center',
    marginVertical: Spacing.two,
  },
  fila: {
    flexDirection: 'row',
  },
  derecha: {
    justifyContent: 'flex-end',
  },
  izquierda: {
    justifyContent: 'flex-start',
  },
  burbuja: {
    maxWidth: '80%',
    borderRadius: Radius.large,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    gap: Spacing.half,
  },
  hora: {
    opacity: 0.8,
    alignSelf: 'flex-end',
  },
});
