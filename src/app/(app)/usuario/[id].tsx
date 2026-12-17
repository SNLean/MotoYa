import { Redirect, Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';

import { PostCard } from '@/components/post-card';
import { Confirmacion } from '@/components/ui/confirmacion';
import { Avatar } from '@/components/ui/avatar';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { describirMoto, primerNombre } from '@/lib/formato';
import { cargarPaginaPerfil } from '@/lib/datos/publicaciones';
import { supabase } from '@/lib/supabase';
import type { PerfilPublico } from '@/types/models';
import { avisarError, conAviso } from '@/lib/avisos';
import { useAppStore, usePerfil, useRelacion } from '@/store/app-store';

export default function UsuarioScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const perfil = usePerfil(id);
  const yo = useAppStore((s) => s.yo?.id);
  const bloqueado = useAppStore((s) => s.bloqueados?.includes(id));
  if (yo === id) return <Redirect href="/perfil" />;
  if (!perfil || !yo || bloqueado) {
    return <EmptyState icono="perfil" titulo="No encontramos este perfil" />;
  }
  return <Perfil key={`${yo}:${id}`} perfil={perfil} yo={yo} />;
}

function Perfil({ perfil, yo }: { perfil: PerfilPublico; yo: string }) {
  const { id } = perfil;
  const c = useTheme();
  const router = useRouter();
  const relacion = useRelacion(id);
  const publicaciones = useAppStore((s) => s.publicaciones);
  const marca = useAppStore((s) => s.promociones?.find((p) => p.autor === id)?.marca);
  const [amigos, contar] = useState<number>();
  const [pagina, cambiarPagina] = useState({ desde: 0 });
  const [lista, guardarLista] = useState<{ ids: string[]; total: number; siguiente: number }>();
  const [fallo, marcarFallo] = useState(false);
  const [confirmarAmistad, setConfirmarAmistad] = useState(false);
  const esAmigo = relacion.tipo === 'amigo';
  useEffect(() => {
    let activo = true;
    if (supabase) {
      supabase.rpc('cantidad_amigos', { persona: id }).then(({ data }) => {
        if (activo) contar(typeof data === 'number' ? data : undefined);
      });
    }
    return () => {
      activo = false;
    };
  }, [id, esAmigo]);

  useEffect(() => {
    if (!supabase) return;
    let activo = true;
    const { desde } = pagina;
    cargarPaginaPerfil(id, desde, useAppStore.getState().publicaciones)
      .then(({ ids, total, faltantes }) => {
        const estado = useAppStore.getState();
        if (!activo || estado.yo?.id !== yo || estado.bloqueados?.includes(id)) return;
        // Puede haber llegado un comentario o una publicación mientras cargaba la página.
        const actuales = new Set(estado.publicaciones.map((p) => p.id));
        const nuevas = faltantes.filter((p) => !actuales.has(p.id));
        if (nuevas.length) estado.recibirPublicaciones([...estado.publicaciones, ...nuevas]);
        guardarLista((anterior) => ({
          ids: [...new Set([...(anterior?.ids ?? []), ...ids])],
          total,
          siguiente: ids.length ? desde + ids.length : total,
        }));
      })
      .catch(() => {
        if (activo) marcarFallo(true);
      });
    return () => {
      activo = false;
    };
  }, [id, pagina, yo]);
  const enviarSolicitud = conAviso(useAppStore((s) => s.enviarSolicitud));
  const aceptarSolicitud = conAviso(useAppStore((s) => s.aceptarSolicitud));
  const eliminarSolicitud = conAviso(useAppStore((s) => s.eliminarSolicitud));
  const eliminarAmigo = conAviso(useAppStore((s) => s.eliminarAmigo));
  const abrirChatDirecto = useAppStore((s) => s.abrirChatDirecto);

  const porId = new Map(publicaciones.filter((p) => p.autorId === id).map((p) => [p.id, p]));
  const suyas = lista ? lista.ids.flatMap((key) => porId.get(key) ?? []) : [...porId.values()];
  const total = supabase ? lista?.total : suyas.length;
  const cargando =
    supabase &&
    !fallo &&
    (!lista || (pagina.desde === lista.siguiente && pagina.desde < lista.total));
  const alias = perfil.nombreCompleto
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, '.');
  const mensaje = async () => {
    try {
      const chatId = await abrirChatDirecto(perfil.id);
      router.push({ pathname: '/chat/[id]', params: { id: chatId } });
    } catch (error) {
      avisarError(error);
    }
  };

  return (
    <>
      <Stack.Screen options={{ title: `@${alias}` }} />
      <FlatList
        contentContainerStyle={styles.lista}
        data={suyas}
        keyExtractor={(p) => p.id}
        renderItem={({ item }) => <PostCard publicacion={item} />}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View style={styles.cabecera}>
            <View style={styles.identidad}>
              <Avatar persona={perfil} ampliable size={82} />
              <View style={styles.datos}>
                <ThemedText type="price">{perfil.nombreCompleto}</ThemedText>
                {marca && (
                  <ThemedText type="smallBold" themeColor="primary">
                    {marca} · Marca destacada
                  </ThemedText>
                )}
                <ThemedText type="small" themeColor="textSecondary">
                  {perfil.moto ? describirMoto(perfil.moto) : 'Todavía sin moto'}
                </ThemedText>
                <View style={styles.totales}>
                  <Dato valor={total} etiqueta={total === 1 ? 'publicación' : 'publicaciones'} />
                  <Dato valor={amigos} etiqueta={amigos === 1 ? 'amigo' : 'amigos'} />
                </View>
              </View>
            </View>
            {!!perfil.ciudad && (
              <ThemedText type="small" themeColor="textSecondary">
                {perfil.ciudad}
              </ThemedText>
            )}
            {!!perfil.bio && <ThemedText>{perfil.bio}</ThemedText>}
            <View style={styles.acciones}>
              {relacion.tipo === 'amigo' ? (
                <Button
                  titulo="Amigos"
                  icono="check"
                  variante="secundario"
                  compacto
                  onPress={() => setConfirmarAmistad(true)}
                />
              ) : null}
              {relacion.tipo === 'ninguna' ? (
                <Button
                  titulo="Agregar amigo"
                  icono="agregarAmigo"
                  compacto
                  onPress={() => enviarSolicitud(perfil.id)}
                />
              ) : null}
              {relacion.tipo === 'enviada' ? (
                <Button
                  titulo="Solicitud enviada"
                  variante="secundario"
                  compacto
                  onPress={() => eliminarSolicitud(relacion.solicitudId)}
                />
              ) : null}
              {relacion.tipo === 'recibida' ? (
                <Button
                  titulo="Aceptar solicitud"
                  icono="check"
                  compacto
                  onPress={() => aceptarSolicitud(relacion.solicitudId)}
                />
              ) : null}
              <Button
                titulo="Mensaje"
                icono="chats"
                variante="secundario"
                compacto
                onPress={mensaje}
              />
            </View>
            {relacion.tipo === 'enviada' ? (
              <ThemedText type="caption" themeColor="textSecondary">
                Tocá para cancelar la solicitud.
              </ThemedText>
            ) : null}
            <ThemedText type="defaultBold" style={[styles.titulo, { borderBottomColor: c.border }]}>
              Publicaciones
            </ThemedText>
          </View>
        }
        ListEmptyComponent={
          total === 0 ? (
            <ThemedText themeColor="textSecondary">
              {primerNombre(perfil)} todavía no publicó nada.
            </ThemedText>
          ) : undefined
        }
        ListFooterComponent={
          cargando ? (
            <ActivityIndicator accessibilityLabel="Cargando publicaciones" />
          ) : fallo || (lista && lista.siguiente < lista.total) ? (
            <Button
              variante="secundario"
              titulo={fallo ? 'Reintentar carga' : 'Ver más publicaciones'}
              onPress={() => {
                marcarFallo(false);
                cambiarPagina({ desde: lista?.siguiente ?? 0 });
              }}
            />
          ) : undefined
        }
      />
      <Confirmacion
        visible={confirmarAmistad && relacion.tipo === 'amigo'}
        titulo="¿Dejar de ser amigos?"
        mensaje={`Se eliminará tu amistad con ${perfil.nombreCompleto}.`}
        confirmar="Eliminar amistad"
        onConfirmar={() => {
          setConfirmarAmistad(false);
          eliminarAmigo(perfil.id);
        }}
        onCancelar={() => setConfirmarAmistad(false)}
      />
    </>
  );
}

function Dato({ valor, etiqueta }: { valor?: number; etiqueta: string }) {
  return (
    <View accessible>
      <ThemedText type="price">{valor ?? '—'}</ThemedText>
      <ThemedText type="caption" themeColor="textSecondary">
        {etiqueta}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  lista: {
    padding: Spacing.three,
    gap: Spacing.three,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  cabecera: { gap: Spacing.three },
  identidad: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  datos: { flex: 1, gap: Spacing.one },
  totales: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three, marginTop: Spacing.two },
  titulo: { borderBottomWidth: StyleSheet.hairlineWidth, paddingVertical: Spacing.two },
  acciones: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
});
