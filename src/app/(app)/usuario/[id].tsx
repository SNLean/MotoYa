import { Redirect, Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { FormScreen } from '@/components/form-screen';
import { PostCard } from '@/components/post-card';
import { ProfileHeader } from '@/components/profile-header';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Spacing } from '@/constants/theme';
import { primerNombre } from '@/lib/formato';
import { avisarError, conAviso } from '@/lib/avisos';
import { useAppStore, usePerfil, useRelacion } from '@/store/app-store';

export default function UsuarioScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const perfil = usePerfil(id);
  const relacion = useRelacion(id);
  const publicaciones = useAppStore((s) => s.publicaciones);
  const enviarSolicitud = conAviso(useAppStore((s) => s.enviarSolicitud));
  const aceptarSolicitud = conAviso(useAppStore((s) => s.aceptarSolicitud));
  const eliminarSolicitud = conAviso(useAppStore((s) => s.eliminarSolicitud));
  const eliminarAmigo = conAviso(useAppStore((s) => s.eliminarAmigo));
  const abrirChatDirecto = useAppStore((s) => s.abrirChatDirecto);

  if (relacion.tipo === 'yo') return <Redirect href="/perfil" />;
  if (!perfil) {
    return <EmptyState icono="perfil" titulo="No encontramos este perfil" />;
  }

  const suyas = publicaciones.filter((p) => p.autorId === perfil.id);
  const mensaje = async () => {
    try {
      const chatId = await abrirChatDirecto(perfil.id);
      router.push({ pathname: '/chat/[id]', params: { id: chatId } });
    } catch (error) {
      avisarError(error);
    }
  };

  return (
    <FormScreen>
      <Stack.Screen options={{ title: perfil.nombreCompleto }} />
      <ProfileHeader perfil={perfil} publicaciones={suyas.length}>
        <View style={styles.acciones}>
          {relacion.tipo === 'amigo' ? (
            <Button
              titulo="Amigos"
              icono="check"
              variante="secundario"
              compacto
              onPress={() => eliminarAmigo(perfil.id)}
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
          <Button titulo="Mensaje" icono="chats" variante="secundario" compacto onPress={mensaje} />
        </View>
        {relacion.tipo === 'amigo' || relacion.tipo === 'enviada' ? (
          <ThemedText type="caption" themeColor="textSecondary">
            {relacion.tipo === 'amigo'
              ? 'Tocá "Amigos" para dejar de ser amigos.'
              : 'Tocá para cancelar la solicitud.'}
          </ThemedText>
        ) : null}
      </ProfileHeader>

      <ThemedText type="subtitle">Publicaciones</ThemedText>
      {suyas.length ? (
        suyas.map((p) => <PostCard key={p.id} publicacion={p} />)
      ) : (
        <ThemedText themeColor="textSecondary">
          {primerNombre(perfil)} todavía no publicó nada.
        </ThemedText>
      )}
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  acciones: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
});
