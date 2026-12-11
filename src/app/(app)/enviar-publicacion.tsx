import { useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { FlatList, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { mensajeDeError } from '@/lib/datos/error';
import { enlacePublicacion } from '@/lib/enlace-publicacion';
import { useAppStore } from '@/store/app-store';

export default function EnviarPublicacion() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const c = useTheme();
  const router = useRouter();
  const inset = useSafeAreaInsets();
  const yo = useAppStore((s) => s.yo?.id);
  const usuarios = useAppStore((s) => s.usuarios);
  const chats = useAppStore((s) => s.chats);
  const bloqueados = useAppStore((s) => s.bloqueados);
  const [buscar, setBuscar] = useState('');
  const [elegido, elegir] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  const pendiente = useRef(false);
  const grupos = chats
    .filter((chat) => chat.tipo === 'grupo' && yo && chat.miembros.includes(yo))
    .map((chat) => ({ id: chat.id, nombreCompleto: chat.nombre || 'Grupo', grupo: true }));
  const personas = Object.values(usuarios)
    .filter((p) => p.id !== yo && !bloqueados?.includes(p.id))
    .map((p) => ({ id: p.id, nombreCompleto: p.nombreCompleto, grupo: false }));
  const destinos = [...personas, ...grupos];
  const destino = destinos.find((d) => d.id === elegido);
  const resultados = destinos.filter((d) =>
    d.nombreCompleto.toLocaleLowerCase().includes(buscar.trim().toLocaleLowerCase()),
  );
  async function enviar() {
    if (!destino || pendiente.current) return;
    pendiente.current = true;
    setEnviando(true);
    setError('');
    try {
      const store = useAppStore.getState();
      if (!yo || !store.publicaciones.some((p) => p.id === id))
        throw new Error('Publicación no disponible.');
      const chat = destino.grupo ? destino.id : await store.abrirChatDirecto(destino.id);
      if (useAppStore.getState().yo?.id !== yo) return;
      await store.enviarMensaje(chat, enlacePublicacion(id));
      if (router.canGoBack()) router.back();
    } catch (e) {
      setError(mensajeDeError(e));
    } finally {
      pendiente.current = false;
      setEnviando(false);
    }
  }
  return (
    <View style={[styles.panel, { backgroundColor: c.card }]}>
      <FlatList
        data={resultados}
        keyExtractor={(item) => item.id}
        numColumns={3}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.lista}
        ListHeaderComponent={
          <View style={styles.cabecera}>
            <View style={[styles.buscar, { backgroundColor: c.backgroundElement }]}>
              <Icon nombre="buscar" color={c.textSecondary} size={20} />
              <TextInput
                accessibilityLabel="Buscar destinatario"
                placeholder="Buscar"
                placeholderTextColor={c.textSecondary}
                style={{ flex: 1, color: c.text, fontSize: 16 }}
                value={buscar}
                onChangeText={setBuscar}
              />
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Cerrar"
              disabled={enviando}
              onPress={() => router.back()}
              style={styles.cerrar}>
              <Icon nombre="cerrar" color={c.textSecondary} />
            </Pressable>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.vacio}>
            <ThemedText type="defaultBold" style={styles.nombre}>
              {buscar.trim() ? 'Sin resultados' : 'No hay destinatarios disponibles'}
            </ThemedText>
            <ThemedText themeColor="textSecondary" style={styles.nombre}>
              {buscar.trim()
                ? 'Probá con otro nombre.'
                : 'Acá vas a ver personas y grupos para enviarles la publicación.'}
            </ThemedText>
          </View>
        }
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: elegido === item.id }}
            disabled={enviando}
            onPress={() => elegir(item.id)}
            style={styles.persona}>
            <View
              style={[
                styles.avatar,
                { borderColor: elegido === item.id ? c.primary : 'transparent' },
              ]}>
              <Avatar persona={item} size={56} />
            </View>
            <ThemedText type="small" numberOfLines={2} style={styles.nombre}>
              {item.nombreCompleto}
            </ThemedText>
          </Pressable>
        )}
      />
      {!!(destino || error) && (
        <View
          style={[
            styles.pie,
            { borderColor: c.border, paddingBottom: Math.max(inset.bottom, Spacing.three) },
          ]}>
          {!!error && <ThemedText accessibilityRole="alert">{error}</ThemedText>}
          {destino && (
            <Button
              titulo={`Enviar a ${destino.nombreCompleto}`}
              cargando={enviando}
              onPress={enviar}
            />
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { flex: 1 },
  cabecera: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    marginBottom: Spacing.three,
  },
  buscar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    minHeight: 48,
    borderRadius: 24,
  },
  cerrar: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  lista: { paddingHorizontal: Spacing.three, paddingTop: 30, paddingBottom: Spacing.three },
  vacio: {
    alignItems: 'center',
    paddingHorizontal: Spacing.three,
    paddingVertical: 32,
    gap: Spacing.two,
  },
  persona: { width: '33.333%', alignItems: 'center', padding: 8, gap: 6 },
  avatar: { padding: 2, borderRadius: 40, borderWidth: 2 },
  nombre: { textAlign: 'center' },
  pie: { borderTopWidth: StyleSheet.hairlineWidth, padding: Spacing.three, gap: 8 },
});
