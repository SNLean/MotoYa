import { Link, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FilaChat, useColoresLista } from '@/components/fila-chat';
import { ThemedText } from '@/components/themed-text';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Confirmacion } from '@/components/ui/confirmacion';
import { EmptyState } from '@/components/ui/empty-state';
import { Icon } from '@/components/ui/icon';
import { Fuentes, MaxContentWidth, Spacing } from '@/constants/theme';
import { estaBorrado, mensajesVisibles, usePreferenciasChat } from '@/hooks/use-preferencias-chat';
import { describirMoto } from '@/lib/formato';
import { conAviso } from '@/lib/avisos';
import { useAppStore, usePerfil } from '@/store/app-store';
import type { Id, Mensaje, PerfilPublico } from '@/types/models';

/** Chats y grupos van juntos en «Mensajes»; las solicitudes recibidas viven en Notificaciones. */
const secciones = { mensajes: 'Mensajes', amigos: 'Amigos' } as const;
type Seccion = keyof typeof secciones;

function normalizar(texto: string) {
  return texto
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function vistaPrevia(mensaje: Mensaje) {
  return (
    mensaje.texto ||
    (mensaje.adjunto ? { foto: 'Foto', video: 'Video', audio: 'Audio' }[mensaje.adjunto.tipo] : '')
  );
}

export default function ChatsScreen() {
  const c = useColoresLista();
  const { seccion: pedida } = useLocalSearchParams<{ seccion?: string }>();
  const [seccion, setSeccion] = useState<Seccion>('mensajes');
  const [nuevo, setNuevo] = useState(false);
  // Desde el perfil se llega directo a «Amigos».
  useFocusEffect(
    useCallback(() => {
      if (pedida !== 'amigos') return;
      setSeccion(pedida);
      setNuevo(false);
      router.setParams({ seccion: undefined });
    }, [pedida]),
  );
  const [verArchivo, setVerArchivo] = useState(false);
  const [busqueda, setBusqueda] = useState('');
  const [borrar, setBorrar] = useState<{ id: Id; titulo: string } | null>(null);
  const termino = normalizar(busqueda);
  const personas = nuevo || seccion !== 'mensajes';
  const { preferencias, cambiar, listo } = usePreferenciasChat();
  const chats = useAppStore((s) => s.chats);
  const usuarios = useAppStore((s) => s.usuarios);
  const miId = useAppStore((s) => s.yo?.id);

  const filas = useMemo(() => {
    if (!listo) return [];
    return chats
      .filter((chat) => !estaBorrado(chat, preferencias[chat.id]))
      .map((chat) => {
        const p = preferencias[chat.id];
        const mensajes = mensajesVisibles(chat, p);
        const ultimo = mensajes.at(-1);
        const otro = chat.tipo === 'directo' ? chat.miembros.find((id) => id !== miId) : undefined;
        const desactivado = otro && chat.desactivados?.includes(otro);
        const persona = otro && !desactivado ? usuarios[otro] : undefined;
        const nombre =
          chat.tipo === 'grupo'
            ? (chat.nombre ?? 'Grupo')
            : !otro
              ? 'Usuario eliminado'
              : desactivado
                ? 'Usuario desactivado'
                : (persona?.nombreCompleto ?? 'Chat');
        const titulo = ((persona || chat.tipo === 'grupo') && p?.apodo?.trim()) || nombre;
        const leido = p?.leidoHasta ? Date.parse(p.leidoHasta) : 0;
        const pendientes = mensajes.reduce(
          (n, m) => (m.autorId !== miId && Date.parse(m.enviadoEn) > leido ? n + 1 : n),
          0,
        );
        return {
          id: chat.id,
          tipo: chat.tipo,
          nombre,
          titulo,
          persona,
          mensajes,
          pendientes,
          archivado: !!p?.archivado,
          silenciado: !!p?.silenciado,
          fecha: ultimo ? Date.parse(ultimo.enviadoEn) : 0,
          texto: ultimo
            ? vistaPrevia(ultimo)
            : chat.tipo === 'grupo'
              ? `${chat.miembros.length} integrantes`
              : 'Empezá la conversación',
        };
      })
      .sort((a, b) => b.fecha - a.fecha);
  }, [chats, usuarios, miId, preferencias, listo]);

  const contadores = { mensajes: 0, amigos: 0 };
  let guardados = 0;
  for (const fila of filas) {
    if (fila.archivado) guardados++;
    if (!fila.archivado && !fila.silenciado && fila.pendientes) contadores.mensajes++;
  }
  const archivo = verArchivo && guardados > 0;
  const visibles = filas.flatMap((fila) => {
    if (personas || fila.archivado !== archivo) return [];
    if (
      !termino ||
      normalizar(fila.titulo).includes(termino) ||
      normalizar(fila.nombre).includes(termino)
    )
      return [fila];
    for (let i = fila.mensajes.length - 1; i >= 0; i--) {
      const texto = vistaPrevia(fila.mensajes[i]);
      if (normalizar(texto).includes(termino)) return [{ ...fila, texto }];
    }
    return [];
  });
  const placeholder = personas ? 'Buscar personas' : 'Buscar chats o mensajes';

  function seleccionar(tab: Seccion, crear = false, archivados = false) {
    setSeccion(tab);
    setNuevo(crear);
    setVerArchivo(archivados);
    setBusqueda('');
  }

  const sinResultados = (
    <EmptyState
      icono="buscar"
      titulo="Sin coincidencias"
      descripcion="Probá con otro nombre o palabra.">
      <Button titulo="Limpiar búsqueda" variante="secundario" onPress={() => setBusqueda('')} />
    </EmptyState>
  );

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={[styles.flex, { backgroundColor: c.card }]}>
      <View style={styles.ancho}>
        <View style={styles.cabecera}>
          <View style={styles.linea}>
            <ThemedText type="title" accessibilityRole="header" style={styles.titulo}>
              {nuevo ? 'Nuevo chat' : archivo ? 'Archivados' : 'Chats'}
            </ThemedText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={nuevo ? 'Cancelar' : 'Nuevo chat'}
              onPress={() => seleccionar(seccion, !nuevo, archivo)}
              style={styles.nuevo}>
              <Icon nombre={nuevo ? 'cerrar' : 'editar'} color={c.text} size={24} />
            </Pressable>
          </View>
          <View style={[styles.linea, styles.buscar, { backgroundColor: c.backgroundElement }]}>
            <Icon nombre="buscar" color={c.textSecondary} size={18} />
            <TextInput
              value={busqueda}
              onChangeText={setBusqueda}
              returnKeyType="search"
              accessibilityLabel={placeholder}
              placeholder={placeholder}
              placeholderTextColor={c.textSecondary}
              autoCorrect={false}
              style={[styles.input, { color: c.text }]}
            />
            {busqueda ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Limpiar búsqueda"
                hitSlop={10}
                onPress={() => setBusqueda('')}>
                <Icon nombre="cerrar" color={c.textSecondary} size={19} />
              </Pressable>
            ) : null}
          </View>
        </View>
        {!nuevo && (
          <View style={[styles.tabs, { borderColor: c.border }]}>
            {(Object.keys(secciones) as Seccion[]).map((tab) => (
              <Pressable
                key={tab}
                accessibilityRole="tab"
                accessibilityState={{ selected: tab === seccion }}
                onPress={() => seleccionar(tab)}
                style={[styles.tab, { borderColor: tab === seccion ? c.primary : 'transparent' }]}>
                <ThemedText
                  type="smallBold"
                  style={{ color: tab === seccion ? c.primary : c.textSecondary }}>
                  {secciones[tab]}
                </ThemedText>
                {contadores[tab] > 0 && (
                  <ThemedText
                    type="caption"
                    style={[styles.contador, { color: c.onPrimary, backgroundColor: c.primary }]}>
                    {contadores[tab]}
                  </ThemedText>
                )}
              </Pressable>
            ))}
          </View>
        )}
        {personas ? (
          <ScrollView
            key={String(nuevo)}
            keyboardShouldPersistTaps="handled"
            automaticallyAdjustKeyboardInsets>
            <Amigos
              vista={nuevo ? 'nuevo' : 'amigos'}
              termino={termino}
              sinResultados={sinResultados}
              alAbrir={() => seleccionar('mensajes')}
            />
          </ScrollView>
        ) : !listo ? (
          <ActivityIndicator color={c.primary} style={styles.flex} />
        ) : (
          <FlatList
            key={`${seccion}-${archivo}`}
            data={visibles}
            keyboardShouldPersistTaps="handled"
            automaticallyAdjustKeyboardInsets
            keyExtractor={(item) => item.id}
            ListHeaderComponent={
              <>
                {guardados > 0 && (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => seleccionar(seccion, false, !archivo)}
                    style={[styles.linea, styles.archivo]}>
                    <Icon
                      nombre={archivo ? 'atras' : 'archivarChat'}
                      color={c.textSecondary}
                      size={20}
                    />
                    <ThemedText type="smallBold" themeColor="textSecondary">
                      {archivo ? 'Volver a Mensajes' : `Archivados (${guardados})`}
                    </ThemedText>
                  </Pressable>
                )}
                {!archivo && !termino && <AmigosAMano />}
              </>
            }
            renderItem={({ item }) => (
              <FilaChat
                fila={item}
                archivar={conAviso(async () => {
                  await cambiar(item.id, { archivado: !archivo });
                  if (archivo && guardados === 1) seleccionar(seccion);
                })}
                borrar={() => setBorrar({ id: item.id, titulo: item.titulo })}
              />
            )}
            ListEmptyComponent={
              termino ? (
                sinResultados
              ) : (
                <EmptyState
                  icono="chats"
                  titulo="Todavía no hay mensajes"
                  descripcion="Escribile a un amigo o armá un grupo para la próxima salida.">
                  <Button titulo="Nuevo mensaje" onPress={() => seleccionar('mensajes', true)} />
                </EmptyState>
              )
            }
          />
        )}
      </View>
      {borrar && (
        <Confirmacion
          visible
          titulo="¿Borrar chat para mí?"
          mensaje={`Se ocultará el historial de «${borrar.titulo}» solo en este dispositivo. Los mensajes seguirán en el servidor y en los demás dispositivos.`}
          confirmar="Borrar para mí"
          onCancelar={() => setBorrar(null)}
          onConfirmar={() => {
            conAviso(cambiar)(borrar.id, {
              // El reloj del dispositivo puede estar adelantado al del servidor.
              borradoHasta:
                chats.find((chat) => chat.id === borrar.id)?.mensajes.at(-1)?.enviadoEn ??
                new Date(0).toISOString(),
              archivado: false,
            });
            if (archivo && guardados === 1) seleccionar(seccion);
            setBorrar(null);
          }}
        />
      )}
    </SafeAreaView>
  );
}

/** Los amigos, a un toque: abre el chat sin pasar por otra pantalla. */
function AmigosAMano() {
  const amigos = useAppStore((s) => s.amigos);
  const usuarios = useAppStore((s) => s.usuarios);
  const abrirChat = useAppStore((s) => s.abrirChatDirecto);
  const [abriendo, setAbriendo] = useState(false);
  const personas = amigos.flatMap((id) => usuarios[id] ?? []);
  if (!personas.length) return null;
  const abrir = conAviso(async (id: Id) => {
    if (abriendo) return;
    setAbriendo(true);
    try {
      const chat = await abrirChat(id);
      router.push({ pathname: '/chat/[id]', params: { id: chat } });
    } finally {
      setAbriendo(false);
    }
  });
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.aMano}>
      {personas.map((persona) => (
        <Pressable
          key={persona.id}
          accessibilityRole="button"
          accessibilityLabel={`Escribirle a ${persona.nombreCompleto}`}
          onPress={() => abrir(persona.id)}
          style={styles.amigoAMano}>
          <Avatar persona={persona} size={60} />
          <ThemedText type="caption" numberOfLines={1}>
            {persona.nombreCompleto.split(' ')[0]}
          </ThemedText>
        </Pressable>
      ))}
    </ScrollView>
  );
}

function Amigos({
  vista,
  termino,
  sinResultados,
  alAbrir,
}: {
  vista: 'nuevo' | 'amigos';
  termino: string;
  sinResultados: React.ReactNode;
  alAbrir: () => void;
}) {
  const c = useColoresLista();
  const nuevo = vista === 'nuevo';
  const [abriendo, setAbriendo] = useState<Id>();
  const abrirChat = useAppStore((s) => s.abrirChatDirecto);
  const miId = useAppStore((s) => s.yo?.id);
  const amigos = useAppStore((s) => s.amigos);
  const solicitudes = useAppStore((s) => s.solicitudes);
  const usuarios = useAppStore((s) => s.usuarios);
  const eliminarSolicitud = conAviso(useAppStore((s) => s.eliminarSolicitud));
  const enviarSolicitud = conAviso(useAppStore((s) => s.enviarSolicitud));

  const coincide = (id: Id) => {
    const persona = usuarios[id];
    return (
      persona &&
      (!termino || normalizar(`${persona.nombreCompleto} ${resumen(persona)}`).includes(termino))
    );
  };
  const contactos = amigos
    .filter(coincide)
    .sort((a, b) => usuarios[a].nombreCompleto.localeCompare(usuarios[b].nombreCompleto, 'es'));
  const enviadas = solicitudes.filter((s) => s.deId === miId && coincide(s.paraId));
  const conSolicitud = new Set(solicitudes.flatMap((s) => [s.deId, s.paraId]));
  const sugerencias = Object.values(usuarios).filter(
    (u) => u.id !== miId && !amigos.includes(u.id) && !conSolicitud.has(u.id) && coincide(u.id),
  );

  const iniciar = conAviso(async (id: Id) => {
    setAbriendo(id);
    try {
      const chat = await abrirChat(id);
      alAbrir();
      router.push({ pathname: '/chat/[id]', params: { id: chat } });
    } finally {
      setAbriendo(undefined);
    }
  });

  if (termino && !contactos.length && (nuevo || !(sugerencias.length + enviadas.length)))
    return sinResultados;

  const lista = contactos.length ? (
    contactos.map((id) => (
      <FilaPersona
        key={id}
        id={id}
        iniciar={nuevo ? () => iniciar(id) : undefined}
        deshabilitado={!!abriendo}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Chatear con ${usuarios[id].nombreCompleto}`}
          disabled={!!abriendo}
          onPress={() => iniciar(id)}
          style={styles.escribir}>
          {abriendo === id ? (
            <ActivityIndicator color={c.primary} />
          ) : (
            <Icon nombre="privado" color={c.text} size={22} />
          )}
        </Pressable>
      </FilaPersona>
    ))
  ) : (
    <ThemedText type="small" themeColor="textSecondary">
      Todavía no sumaste amigos.
    </ThemedText>
  );

  if (nuevo)
    return (
      <View style={styles.seccion}>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/nuevo-grupo')}
          style={[styles.persona, styles.contacto, { borderColor: c.border }]}>
          <View style={[styles.emblema, { backgroundColor: c.primarySoft }]}>
            <Icon nombre="grupo" color={c.onPrimarySoft} size={24} />
          </View>
          <ThemedText type="defaultBold" style={styles.flex}>
            Crear un grupo
          </ThemedText>
          <Icon nombre="siguiente" color={c.textSecondary} size={18} />
        </Pressable>
        {lista}
      </View>
    );
  return (
    <View style={styles.seccion}>
      {(!termino || contactos.length > 0) && (
        <Bloque titulo={`Tus amigos (${contactos.length})`}>{lista}</Bloque>
      )}

      {enviadas.length ? (
        <Bloque titulo="Solicitudes que enviaste">
          {enviadas.map((s) => (
            <FilaPersona key={s.id} id={s.paraId}>
              <Button
                titulo="Cancelar"
                variante="secundario"
                compacto
                onPress={() => eliminarSolicitud(s.id)}
              />
            </FilaPersona>
          ))}
        </Bloque>
      ) : null}

      {sugerencias.length ? (
        <Bloque titulo="Gente de la comunidad">
          {sugerencias.map((u) => (
            <FilaPersona key={u.id} id={u.id}>
              <Button
                titulo="Agregar"
                variante="secundario"
                compacto
                onPress={() => enviarSolicitud(u.id)}
              />
            </FilaPersona>
          ))}
        </Bloque>
      ) : null}
    </View>
  );
}

function Bloque({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <View style={styles.bloque}>
      <ThemedText type="smallBold" themeColor="textSecondary" accessibilityRole="header">
        {titulo}
      </ThemedText>
      {children}
    </View>
  );
}

function FilaPersona({
  id,
  iniciar,
  deshabilitado,
  children,
}: {
  id: Id;
  iniciar?: () => void;
  deshabilitado?: boolean;
  children?: React.ReactNode;
}) {
  const persona = usePerfil(id);
  const c = useColoresLista();
  if (!persona) return null;
  const datos = (
    <>
      <Avatar persona={persona} size={54} />
      <View style={styles.flex}>
        <ThemedText type="defaultBold" numberOfLines={1}>
          {persona.nombreCompleto}
        </ThemedText>
        <ThemedText type="caption" themeColor="textSecondary" numberOfLines={1}>
          {resumen(persona)}
        </ThemedText>
      </View>
    </>
  );
  return (
    <View style={[styles.persona, styles.contacto, { borderColor: c.border }]}>
      {iniciar ? (
        <Pressable
          accessibilityRole="button"
          disabled={deshabilitado}
          onPress={iniciar}
          style={styles.personaLink}>
          {datos}
        </Pressable>
      ) : (
        <Link href={{ pathname: '/usuario/[id]', params: { id } }} asChild>
          <Pressable accessibilityRole="link" style={styles.personaLink}>
            {datos}
          </Pressable>
        </Link>
      )}
      {children ? <View style={styles.acciones}>{children}</View> : null}
    </View>
  );
}

function resumen(persona: PerfilPublico): string {
  const moto = persona.moto ? describirMoto(persona.moto) : 'Sin moto';
  return persona.ciudad ? `${persona.ciudad} · ${moto}` : moto;
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  ancho: { flex: 1, maxWidth: MaxContentWidth, width: '100%', alignSelf: 'center' },
  cabecera: { paddingHorizontal: 18, paddingTop: 18, gap: 16, paddingBottom: 9 },
  linea: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  titulo: { flex: 1, fontSize: 30, letterSpacing: -0.8 },
  nuevo: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: -10,
  },
  aMano: { paddingHorizontal: 14, paddingVertical: 12, gap: 6 },
  amigoAMano: { width: 76, alignItems: 'center', gap: 6 },
  escribir: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  emblema: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buscar: { borderRadius: 15, paddingHorizontal: 13, minHeight: 46 },
  input: { flex: 1, minHeight: 46, fontFamily: Fuentes.regular, fontSize: 15 },
  tabs: {
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 46,
    borderBottomWidth: 3,
  },
  contador: {
    minWidth: 20,
    lineHeight: 20,
    paddingHorizontal: 5,
    borderRadius: 10,
    fontFamily: Fuentes.bold,
    overflow: 'hidden',
    fontSize: 11,
    textAlign: 'center',
  },
  archivo: { minHeight: 48, paddingHorizontal: 20 },
  seccion: { padding: 18, gap: Spacing.three },
  contacto: { paddingVertical: 13, borderBottomWidth: StyleSheet.hairlineWidth },
  bloque: {
    gap: Spacing.two,
  },
  persona: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  personaLink: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  acciones: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
});
