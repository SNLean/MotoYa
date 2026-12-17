import { Image } from 'expo-image';
import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';

import { BarraChat, MedioChat } from '@/components/multimedia-chat';
import { DetallesChat } from '@/components/detalles-chat';
import { Avatar } from '@/components/ui/avatar';
import { Icon } from '@/components/ui/icon';
import { mensajesVisibles, usePreferenciasChat } from '@/hooks/use-preferencias-chat';
import { enviarAdjuntoChat } from '@/lib/datos/adjuntos-chat';
import { normalizarBusqueda } from '@/lib/sugerencias';
import { ThemedText } from '@/components/themed-text';
import { EmptyState } from '@/components/ui/empty-state';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { primerNombre, tiempoRelativo } from '@/lib/formato';
import { publicacionEnMensaje } from '@/lib/enlace-publicacion';
import { cargarFaltantes } from '@/lib/datos/publicaciones';
import { avisarError, conAviso } from '@/lib/avisos';
import { supabaseConfigurado } from '@/lib/supabase';
import { fuenteHistoria } from '@/lib/historias';
import { useAppStore, usePerfil } from '@/store/app-store';
import type { Mensaje } from '@/types/models';

export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const c = useTheme();
  const lista = useRef<FlatList<Mensaje>>(null);
  const chat = useAppStore((s) => s.chats.find((x) => x.id === id));
  const miId = useAppStore((s) => s.yo?.id);
  const enviarMensaje = useAppStore((s) => s.enviarMensaje);
  const [detalles, setDetalles] = useState(false);
  const [busqueda, setBusqueda] = useState<string | null>(null);
  const { preferencias, cambiar, listo } = usePreferenciasChat();
  const preferencia = preferencias[id];
  const ultimo = chat?.mensajes.at(-1)?.enviadoEn;
  useFocusEffect(
    useCallback(() => {
      if (
        listo &&
        ultimo &&
        !detalles &&
        busqueda === null &&
        (!preferencia?.leidoHasta || Date.parse(ultimo) > Date.parse(preferencia.leidoHasta))
      ) {
        void cambiar(id, { leidoHasta: ultimo }).catch(avisarError);
      }
    }, [listo, ultimo, detalles, busqueda, preferencia, id, cambiar]),
  );
  const otro = usePerfil(
    chat?.tipo === 'directo' ? chat.miembros.find((m) => m !== miId) : undefined,
  );

  if (!chat) return <EmptyState icono="chats" titulo="Este chat no existe" />;
  if (!listo || !miId) return null;

  const directo = chat.tipo === 'directo';
  const desactivado = directo && !!chat.desactivados?.length;
  const eliminado = directo && !chat.miembros.some((m) => m !== miId);
  const titulo =
    chat.tipo === 'grupo'
      ? (chat.nombre ?? 'Grupo')
      : eliminado
        ? 'Usuario eliminado'
        : desactivado
          ? 'Usuario desactivado'
          : preferencia?.apodo || otro?.nombreCompleto || 'Chat';
  const visibles = mensajesVisibles(chat, preferencia);
  const filtro = normalizarBusqueda(busqueda ?? '');
  const mensajes = filtro
    ? visibles.filter((m) => normalizarBusqueda(m.texto).includes(filtro))
    : visibles;
  const disponible = !desactivado && !eliminado;
  async function adjuntar(uri: string, mime: string) {
    if (!miId) return;
    const mensaje = await enviarAdjuntoChat(id, miId, uri, mime);
    const estado = useAppStore.getState();
    if (estado.yo?.id === miId) estado.recibirMensaje(id, mensaje);
  }

  return (
    <KeyboardAvoidingView
      style={[styles.flex, { backgroundColor: c.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 100 : 0}>
      <Stack.Screen
        options={{
          title: titulo,
          headerBackButtonDisplayMode: 'minimal',
          headerTitle: () => (
            <View style={styles.cabecera}>
              {disponible && otro && directo ? <Avatar persona={otro} size={36} ampliable /> : null}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Detalles de ${titulo}`}
                onPress={() => setDetalles(true)}
                style={styles.identidad}>
                <ThemedText type="defaultBold" numberOfLines={1} style={{ flexShrink: 1 }}>
                  {titulo}
                </ThemedText>
                <Icon nombre="siguiente" size={16} color={c.textSecondary} />
              </Pressable>
            </View>
          ),
        }}
      />
      {detalles ? (
        <DetallesChat
          chat={chat}
          titulo={titulo}
          persona={disponible && directo ? otro : undefined}
          mensajes={visibles}
          cerrar={() => setDetalles(false)}
          buscar={() => {
            setDetalles(false);
            setBusqueda('');
          }}
        />
      ) : null}
      {busqueda !== null ? (
        <View style={[styles.cabecera, { paddingHorizontal: Spacing.three }]}>
          <TextInput
            autoFocus
            placeholder="Buscar en el chat"
            accessibilityLabel="Buscar en el chat"
            placeholderTextColor={c.textSecondary}
            value={busqueda}
            onChangeText={setBusqueda}
            style={{ flex: 1, color: c.text, fontSize: 16, minHeight: 46 }}
          />
          <Pressable
            onPress={() => setBusqueda(null)}
            accessibilityLabel="Cerrar búsqueda"
            hitSlop={10}>
            <Icon nombre="cerrar" color={c.text} />
          </Pressable>
        </View>
      ) : null}
      <FlatList
        ref={lista}
        data={mensajes}
        keyExtractor={(m) => m.id}
        renderItem={({ item, index }) => (
          <Burbuja
            mensaje={item}
            desactivado={chat.desactivados?.includes(item.autorId)}
            esMio={item.autorId === miId}
            mostrarAutor={chat.tipo === 'grupo' && mensajes[index - 1]?.autorId !== item.autorId}
          />
        )}
        contentContainerStyle={styles.lista}
        onContentSizeChange={() => {
          if (!filtro) lista.current?.scrollToEnd({ animated: false });
        }}
        ListHeaderComponent={
          chat.tipo === 'grupo' ? (
            <ThemedText type="caption" themeColor="textSecondary" style={styles.centrado}>
              Grupo de {chat.miembros.length} integrantes
            </ThemedText>
          ) : undefined
        }
        ListEmptyComponent={
          <ThemedText themeColor="textSecondary" style={styles.centrado}>
            {filtro
              ? 'Sin coincidencias.'
              : !disponible
                ? 'No hay mensajes.'
                : 'Escribí el primer mensaje.'}
          </ThemedText>
        }
      />
      {!disponible ? (
        <ThemedText themeColor="textSecondary" style={styles.centrado}>
          {eliminado
            ? 'Esta cuenta ya no existe.'
            : 'No podés enviar mensajes mientras esta cuenta esté desactivada.'}
        </ThemedText>
      ) : (
        <View style={busqueda !== null ? { display: 'none' } : undefined}>
          <BarraChat
            pausada={detalles || busqueda !== null}
            onAdjunto={adjuntar}
            onEnviar={(texto) => enviarMensaje(chat.id, texto)}
          />
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

function Burbuja({
  mensaje,
  desactivado,
  esMio,
  mostrarAutor,
}: {
  mensaje: Mensaje;
  desactivado?: boolean;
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
      const originales = await cargarFaltantes(
        nuevas.flatMap((p) => (p.repostDe ? [p.repostDe] : [])),
        inicio.publicaciones,
      );
      const actual = useAppStore.getState();
      if (actual.yo?.id !== inicio.yo?.id) return;
      const presentes = new Set(actual.publicaciones.map((p) => p.id));
      actual.recibirPublicaciones([
        ...actual.publicaciones,
        ...[...nuevas, ...originales].filter((p) => !presentes.has(p.id)),
      ]);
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
        {mostrarAutor && !esMio && (desactivado || autor) ? (
          <ThemedText type="caption" themeColor="primary">
            {desactivado || !autor ? 'Usuario desactivado' : primerNombre(autor)}
          </ThemedText>
        ) : null}
        {mensaje.historiaId && !desactivado ? (
          <MiniaturaHistoria historiaId={mensaje.historiaId} esMio={esMio} />
        ) : null}
        {mensaje.adjunto && !desactivado ? (
          <MedioChat adjunto={mensaje.adjunto} />
        ) : publicacionId ? (
          <ThemedText
            accessibilityRole="link"
            onPress={conAviso(abrirPublicacion)}
            style={{ color: esMio ? c.onPrimary : c.primary, textDecorationLine: 'underline' }}>
            Ver publicación compartida
          </ThemedText>
        ) : (
          <ThemedText style={esMio ? { color: c.onPrimary } : undefined}>
            {mensaje.texto}
          </ThemedText>
        )}
        <ThemedText
          type="caption"
          style={[styles.hora, { color: esMio ? c.onPrimary : c.textSecondary }]}>
          {tiempoRelativo(mensaje.enviadoEn)}
        </ThemedText>
      </View>
    </View>
  );
}

function MiniaturaHistoria({ historiaId, esMio }: { historiaId: string; esMio: boolean }) {
  const c = useTheme();
  const [fuente, setFuente] = useState<{ uri: string; headers?: Record<string, string> } | null>(
    null,
  );
  const [noDisponible, setNoDisponible] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let activa = true;
      let solicitud = 0;
      setFuente(null);
      setNoDisponible(false);
      const cargar = async () => {
        const actual = ++solicitud;
        try {
          const nueva = await fuenteHistoria({ ruta: historiaId }, true);
          if (activa && actual === solicitud) {
            setFuente(nueva);
            setNoDisponible(false);
          }
        } catch {
          if (activa && actual === solicitud) {
            setFuente(null);
            setNoDisponible(true);
          }
        }
      };
      void cargar();
      const intervalo = setInterval(() => void cargar(), 60_000);
      return () => {
        activa = false;
        clearInterval(intervalo);
      };
    }, [historiaId]),
  );

  if (noDisponible) {
    return (
      <ThemedText style={esMio ? { color: c.onPrimary } : undefined}>
        Historia no disponible
      </ThemedText>
    );
  }
  if (!fuente) return null;
  return (
    <Image
      source={fuente}
      cachePolicy="none"
      style={styles.miniatura}
      contentFit="cover"
      accessibilityLabel="Historia compartida"
      onError={() => {
        setFuente(null);
        setNoDisponible(true);
      }}
    />
  );
}

const styles = StyleSheet.create({
  cabecera: { flexDirection: 'row', alignItems: 'center', gap: 10, maxWidth: '100%' },
  identidad: { flexDirection: 'row', alignItems: 'center', minHeight: 44, gap: 4, flexShrink: 1 },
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
  miniatura: {
    width: 120,
    height: 160,
    borderRadius: Radius.small,
  },
});
