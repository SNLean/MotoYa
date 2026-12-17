import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FotoAmpliable } from '@/components/foto-ampliable';
import { MedioChat, useUrlAdjunto } from '@/components/multimedia-chat';
import { ThemedText } from '@/components/themed-text';
import { Avatar } from '@/components/ui/avatar';
import { Icon, type NombreIcono } from '@/components/ui/icon';
import { Colors, Fuentes, MaxContentWidth } from '@/constants/theme';
import { usePreferenciasChat } from '@/hooks/use-preferencias-chat';
import { urlAdjuntoChat } from '@/lib/datos/adjuntos-chat';
import { mensajeDeError, ErrorDatos } from '@/lib/datos/error';
import { supabase } from '@/lib/supabase';
import { useAppStore } from '@/store/app-store';
import type { AdjuntoChat, Chat, Mensaje, PerfilPublico } from '@/types/models';

type Props = {
  chat: Chat;
  persona?: PerfilPublico;
  titulo: string;
  mensajes: Mensaje[];
  cerrar: () => void;
  buscar: () => void;
};

type Panel = 'opciones' | 'apodo' | 'bloquear' | 'reportar' | 'reportado';
const c = Colors.dark;

export function DetallesChat({ chat, persona, titulo, mensajes, cerrar, buscar }: Props) {
  const router = useRouter();
  const { preferencias, cambiar } = usePreferenciasChat();
  const preferenciasChat = preferencias[chat.id];
  const [panel, setPanel] = useState<Panel>();
  const [apodo, setApodo] = useState(preferenciasChat?.apodo ?? '');
  const [error, setError] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [video, setVideo] = useState<AdjuntoChat>();
  const archivos = mensajes
    .flatMap((m) =>
      m.adjunto && m.adjunto.tipo !== 'audio' && !chat.desactivados?.includes(m.autorId)
        ? [m.adjunto]
        : [],
    )
    .reverse();

  function abrir(opcion?: Panel) {
    setError('');
    setPanel(opcion);
  }
  async function ejecutar(accion: () => Promise<void>) {
    if (ocupado) return;
    setOcupado(true);
    setError('');
    try {
      await accion();
    } catch (e) {
      setError(mensajeDeError(e));
    } finally {
      setOcupado(false);
    }
  }
  async function reportar(motivo: string) {
    const yo = useAppStore.getState().yo;
    if (!supabase || !yo) throw new ErrorDatos('Para reportar necesitás una cuenta conectada.');
    const { error } = await supabase.from('reportes_chat').insert({
      chat_id: chat.id,
      reportante_id: yo.id,
      motivo,
    });
    if (error && error.code !== '23505')
      throw new ErrorDatos('No pudimos enviar el reporte. Probá de nuevo.');
    abrir('reportado');
  }
  function acceso(icono: NombreIcono, texto: string, accion: () => void) {
    return (
      <Pressable accessibilityRole="button" style={s.acceso} disabled={ocupado} onPress={accion}>
        <Icon nombre={icono} color={c.text} size={24} />
        <ThemedText type="caption" style={s.blanco}>
          {texto}
        </ThemedText>
      </Pressable>
    );
  }
  function opcion(texto: string, accion: () => void, icono?: NombreIcono) {
    return (
      <Pressable
        key={texto}
        accessibilityRole="button"
        disabled={ocupado}
        onPress={accion}
        style={s.fila}>
        {icono && <Icon nombre={icono} color={c.text} size={20} />}
        <ThemedText style={s.blanco}>{texto}</ThemedText>
      </Pressable>
    );
  }
  function volver() {
    if (ocupado) return;
    if (video) setVideo(undefined);
    else if (panel) abrir();
    else cerrar();
  }
  const silenciado = preferenciasChat?.silenciado;
  const archivado = preferenciasChat?.archivado;
  return (
    <Modal animationType="slide" onRequestClose={volver}>
      <SafeAreaView style={s.fondo}>
        <View style={s.contenido}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Volver"
            onPress={volver}
            style={s.volver}>
            <Icon nombre="atras" color={c.text} />
          </Pressable>
          {video ? (
            <View style={s.video}>
              <MedioChat adjunto={video} />
            </View>
          ) : (
            <FlatList
              keyboardShouldPersistTaps="handled"
              numColumns={3}
              data={archivos}
              keyExtractor={(item) => item.ruta}
              ListHeaderComponent={
                <>
                  <View style={s.centro}>
                    {persona ? (
                      <Avatar persona={persona} size={98} ampliable />
                    ) : (
                      <Icon
                        nombre={chat.tipo === 'grupo' ? 'grupo' : 'perfil'}
                        size={78}
                        color={c.textSecondary}
                      />
                    )}
                    <ThemedText type="subtitle" style={[s.blanco, { textAlign: 'center' }]}>
                      {titulo}
                    </ThemedText>
                  </View>
                  <View style={s.accesos}>
                    {persona &&
                      acceso('perfil', 'Perfil', () => {
                        cerrar();
                        router.push({ pathname: '/usuario/[id]', params: { id: persona.id } });
                      })}
                    {acceso('buscar', 'Buscar', buscar)}
                    {acceso(
                      silenciado ? 'silenciado' : 'notificaciones',
                      silenciado ? 'Activar' : 'Silenciar',
                      () => ejecutar(() => cambiar(chat.id, { silenciado: !silenciado })),
                    )}
                    {(persona || chat.tipo === 'grupo') &&
                      acceso('opcionesChat', 'Opciones', () =>
                        abrir(panel === 'opciones' ? undefined : 'opciones'),
                      )}
                  </View>
                  {panel && (
                    <View style={[s.panel, panel === 'opciones' && { alignSelf: 'flex-end' }]}>
                      {panel === 'opciones' && (
                        <>
                          {persona && opcion('Bloquear', () => abrir('bloquear'), 'bloquearChat')}
                          {opcion('Reportar', () => abrir('reportar'), 'reportarChat')}
                        </>
                      )}
                      {panel === 'bloquear' && persona && (
                        <>
                          <ThemedText style={s.blanco}>
                            ¿Bloquear a {persona.nombreCompleto}? Ya no podrán enviarse mensajes
                            directos ni ver sus publicaciones.
                          </ThemedText>
                          {opcion('Bloquear', () =>
                            ejecutar(async () => {
                              await useAppStore.getState().bloquearPersona(persona.id);
                              cerrar();
                              router.back();
                            }),
                          )}
                        </>
                      )}
                      {panel === 'reportar' && (
                        <>
                          <ThemedText style={s.blanco}>¿Por qué reportás este chat?</ThemedText>
                          {['Spam', 'Acoso', 'Otro motivo'].map((motivo) =>
                            opcion(motivo, () => ejecutar(() => reportar(motivo))),
                          )}
                        </>
                      )}
                      {panel === 'reportado' && (
                        <ThemedText style={s.blanco}>Recibimos tu reporte.</ThemedText>
                      )}
                      {panel === 'apodo' && (
                        <>
                          <TextInput
                            accessibilityLabel="Apodo"
                            maxLength={30}
                            autoFocus
                            value={apodo}
                            style={s.input}
                            onChangeText={setApodo}
                            placeholder="Apodo"
                            placeholderTextColor={c.textSecondary}
                          />
                          <ThemedText type="caption" style={s.blanco}>
                            Solo lo ves vos en este dispositivo. Dejalo vacío para quitarlo.
                          </ThemedText>
                          {opcion('Guardar', () =>
                            ejecutar(async () => {
                              await cambiar(chat.id, { apodo: apodo.trim() });
                              abrir();
                            }),
                          )}
                        </>
                      )}
                      {panel !== 'opciones' &&
                        opcion(panel === 'reportado' ? 'Cerrar' : 'Cancelar', () => abrir())}
                    </View>
                  )}
                  {!!error && (
                    <ThemedText accessibilityRole="alert" style={s.error}>
                      {error}
                    </ThemedText>
                  )}
                  {persona &&
                    opcion(
                      'Apodo',
                      () => {
                        setApodo(preferenciasChat?.apodo ?? '');
                        abrir('apodo');
                      },
                      'editar',
                    )}
                  {opcion(
                    archivado ? 'Desarchivar chat' : 'Archivar chat',
                    () =>
                      ejecutar(async () => {
                        await cambiar(chat.id, { archivado: !archivado });
                        cerrar();
                      }),
                    'archivarChat',
                  )}
                  <ThemedText type="defaultBold" style={s.seccion}>
                    Fotos y videos
                  </ThemedText>
                </>
              }
              ListEmptyComponent={
                <ThemedText type="small" style={s.vacio}>
                  Las fotos y los videos que compartan aparecerán acá.
                </ThemedText>
              }
              renderItem={({ item }) => (
                <View style={s.celda}>
                  {item.tipo === 'video' ? (
                    <Pressable
                      accessibilityLabel="Abrir video"
                      accessibilityRole="button"
                      onPress={() => setVideo(item)}
                      style={s.reproducir}>
                      <Icon nombre="galeria" color={c.text} />
                      <ThemedText style={s.blanco}>Video</ThemedText>
                    </Pressable>
                  ) : (
                    <Foto adjunto={item} />
                  )}
                </View>
              )}
            />
          )}
        </View>
      </SafeAreaView>
    </Modal>
  );
}

function Foto({ adjunto }: { adjunto: AdjuntoChat }) {
  const uri = useUrlAdjunto(adjunto);
  if (!uri) return null;
  return (
    <FotoAmpliable uri={uri} alAbrir={() => urlAdjuntoChat(adjunto)}>
      <Image source={{ uri }} cachePolicy="none" style={{ width: '100%', aspectRatio: 1 }} />
    </FotoAmpliable>
  );
}

const s = StyleSheet.create({
  fondo: { flex: 1, backgroundColor: '#0B1014' },
  contenido: { flex: 1, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  centro: { alignItems: 'center', gap: 16, padding: 16 },
  volver: {
    width: 44,
    height: 44,
    margin: 12,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#292F35',
  },
  blanco: { color: '#F6F8FA' },
  accesos: {
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    paddingHorizontal: 12,
    marginBottom: 20,
  },
  acceso: { flex: 1, alignItems: 'center', paddingVertical: 10, gap: 10 },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingHorizontal: 18,
    minHeight: 52,
  },
  panel: { backgroundColor: '#272E34', borderRadius: 20, padding: 12, marginHorizontal: 14 },
  input: {
    fontFamily: Fuentes.regular,
    fontSize: 16,
    color: c.text,
    padding: 12,
    marginBottom: 8,
    backgroundColor: c.background,
    borderRadius: 10,
  },
  seccion: { color: c.text, margin: 18 },
  vacio: { color: c.textSecondary, marginHorizontal: 18 },
  error: { color: c.danger, padding: 16 },
  celda: { width: '33.33%', aspectRatio: 1, padding: 1 },
  reproducir: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: c.card },
  video: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
