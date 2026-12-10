import { Link, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { FormScreen } from '@/components/form-screen';
import { ThemedText } from '@/components/themed-text';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Icon } from '@/components/ui/icon';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { describirMoto, tiempoRelativo } from '@/lib/formato';
import { conAviso } from '@/lib/avisos';
import { useAppStore, usePerfil } from '@/store/app-store';
import type { Chat, Id, PerfilPublico } from '@/types/models';

type Seccion = 'chats' | 'grupos' | 'amigos';

export default function ChatsScreen() {
  const [seccion, setSeccion] = useState<Seccion>('chats');
  const miId = useAppStore((s) => s.yo?.id);
  const recibidas = useAppStore((s) => s.solicitudes.filter((x) => x.paraId === miId).length);

  return (
    <FormScreen>
      <SegmentedControl
        opciones={[
          { valor: 'chats', etiqueta: 'Chats' },
          { valor: 'grupos', etiqueta: 'Grupos' },
          { valor: 'amigos', etiqueta: 'Amigos', contador: recibidas },
        ]}
        valor={seccion}
        onCambiar={setSeccion}
      />
      {seccion === 'chats' ? <ListaChats tipo="directo" /> : null}
      {seccion === 'grupos' ? <ListaChats tipo="grupo" /> : null}
      {seccion === 'amigos' ? <Amigos /> : null}
    </FormScreen>
  );
}

function ListaChats({ tipo }: { tipo: Chat['tipo'] }) {
  const router = useRouter();
  const chats = useAppStore((s) => s.chats);
  const visibles = chats
    .filter((c) => c.tipo === tipo)
    .sort((a, b) => ultimaFecha(b).localeCompare(ultimaFecha(a)));

  return (
    <View style={styles.seccion}>
      {tipo === 'grupo' ? (
        <Button
          titulo="Crear grupo"
          icono="agregar"
          variante="secundario"
          onPress={() => router.push('/nuevo-grupo')}
        />
      ) : null}
      {visibles.length ? (
        <Card style={styles.lista}>
          {visibles.map((chat, i) => (
            <FilaChat key={chat.id} chat={chat} conSeparador={i > 0} />
          ))}
        </Card>
      ) : (
        <EmptyState
          icono={tipo === 'grupo' ? 'grupo' : 'chats'}
          titulo={tipo === 'grupo' ? 'Todavía no estás en grupos' : 'No tenés chats'}
          descripcion={
            tipo === 'grupo'
              ? 'Armá un grupo con tus amigos para organizar salidas.'
              : 'Escribile a alguien desde su perfil o desde una publicación del market.'
          }
        />
      )}
    </View>
  );
}

function FilaChat({ chat, conSeparador }: { chat: Chat; conSeparador: boolean }) {
  const c = useTheme();
  const router = useRouter();
  const miId = useAppStore((s) => s.yo?.id);
  const otroId = chat.miembros.find((id) => id !== miId);
  const otro = usePerfil(chat.tipo === 'directo' ? otroId : undefined);
  const ultimo = ultimoMensaje(chat);
  const titulo =
    chat.tipo === 'grupo' ? (chat.nombre ?? 'Grupo') : otro ? otro.nombreCompleto : 'Chat';

  return (
    <Pressable
      accessibilityRole="link"
      onPress={() => router.push({ pathname: '/chat/[id]', params: { id: chat.id } })}
      style={({ pressed }) => [
        styles.fila,
        conSeparador && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.border },
        pressed && { opacity: 0.7 },
      ]}>
      {chat.tipo === 'directo' && otro ? (
        <Avatar persona={otro} size={44} />
      ) : (
        <View style={[styles.iconoGrupo, { backgroundColor: c.primarySoft }]}>
          <Icon nombre="grupo" color={c.onPrimarySoft} size={22} />
        </View>
      )}
      <View style={styles.flex}>
        <View style={styles.filaTitulo}>
          <ThemedText type="defaultBold" numberOfLines={1} style={styles.flex}>
            {titulo}
          </ThemedText>
          {ultimo ? (
            <ThemedText type="caption" themeColor="textSecondary">
              {tiempoRelativo(ultimo.enviadoEn)}
            </ThemedText>
          ) : null}
        </View>
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
          {ultimo
            ? ultimo.texto
            : chat.tipo === 'grupo'
              ? `${chat.miembros.length} integrantes`
              : 'Empezá la conversación'}
        </ThemedText>
      </View>
    </Pressable>
  );
}

function Amigos() {
  const miId = useAppStore((s) => s.yo?.id);
  const amigos = useAppStore((s) => s.amigos);
  const solicitudes = useAppStore((s) => s.solicitudes);
  const usuarios = useAppStore((s) => s.usuarios);
  const aceptarSolicitud = conAviso(useAppStore((s) => s.aceptarSolicitud));
  const eliminarSolicitud = conAviso(useAppStore((s) => s.eliminarSolicitud));
  const enviarSolicitud = conAviso(useAppStore((s) => s.enviarSolicitud));

  const recibidas = solicitudes.filter((s) => s.paraId === miId);
  const enviadas = solicitudes.filter((s) => s.deId === miId);
  const conSolicitud = new Set(solicitudes.flatMap((s) => [s.deId, s.paraId]));
  const sugerencias = Object.values(usuarios).filter(
    (u) => !amigos.includes(u.id) && !conSolicitud.has(u.id),
  );

  return (
    <View style={styles.seccion}>
      {recibidas.length ? (
        <Bloque titulo="Solicitudes de amistad">
          {recibidas.map((s) => (
            <FilaPersona key={s.id} id={s.deId} accionesAbajo>
              <Button titulo="Aceptar" compacto onPress={() => aceptarSolicitud(s.id)} />
              <Button
                titulo="Rechazar"
                variante="secundario"
                compacto
                onPress={() => eliminarSolicitud(s.id)}
              />
            </FilaPersona>
          ))}
        </Bloque>
      ) : null}

      <Bloque titulo={`Tus amigos (${amigos.length})`}>
        {amigos.length ? (
          amigos.map((id) => <FilaPersona key={id} id={id} />)
        ) : (
          <ThemedText type="small" themeColor="textSecondary">
            Todavía no sumaste amigos.
          </ThemedText>
        )}
      </Bloque>

      {enviadas.length ? (
        <Bloque titulo="Solicitudes enviadas">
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
                icono="agregarAmigo"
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
        {titulo.toUpperCase()}
      </ThemedText>
      <Card>{children}</Card>
    </View>
  );
}

function FilaPersona({
  id,
  accionesAbajo = false,
  children,
}: {
  id: Id;
  /** Pone los botones debajo del nombre, para cuando son varios. */
  accionesAbajo?: boolean;
  children?: React.ReactNode;
}) {
  const persona = usePerfil(id);
  if (!persona) return null;
  return (
    <View style={accionesAbajo ? styles.personaApilada : styles.persona}>
      <Link href={{ pathname: '/usuario/[id]', params: { id } }} asChild>
        <Pressable accessibilityRole="link" style={styles.personaLink}>
          <Avatar persona={persona} size={40} />
          <View style={styles.flex}>
            <ThemedText type="defaultBold" numberOfLines={1}>
              {persona.nombreCompleto}
            </ThemedText>
            <ThemedText type="caption" themeColor="textSecondary" numberOfLines={1}>
              {resumen(persona)}
            </ThemedText>
          </View>
        </Pressable>
      </Link>
      {children ? (
        <View style={[styles.acciones, accionesAbajo && styles.accionesAbajo]}>{children}</View>
      ) : null}
    </View>
  );
}

function resumen(persona: PerfilPublico): string {
  const moto = persona.moto ? describirMoto(persona.moto) : 'Sin moto';
  return persona.ciudad ? `${persona.ciudad} · ${moto}` : moto;
}

function ultimoMensaje(chat: Chat) {
  return chat.mensajes[chat.mensajes.length - 1];
}

function ultimaFecha(chat: Chat): string {
  return ultimoMensaje(chat)?.enviadoEn ?? '';
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  seccion: {
    gap: Spacing.three,
  },
  lista: {
    paddingVertical: 0,
    gap: 0,
  },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingVertical: Spacing.three,
  },
  filaTitulo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  iconoGrupo: {
    width: 44,
    height: 44,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bloque: {
    gap: Spacing.two,
  },
  persona: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.one,
  },
  personaApilada: {
    gap: Spacing.two,
    paddingVertical: Spacing.one,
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
  accionesAbajo: {
    marginLeft: 48,
  },
});
