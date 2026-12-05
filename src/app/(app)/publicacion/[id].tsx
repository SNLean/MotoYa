import { Link, useLocalSearchParams } from 'expo-router';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';

import { MessageBar } from '@/components/message-bar';
import { PostCard } from '@/components/post-card';
import { ThemedText } from '@/components/themed-text';
import { Avatar } from '@/components/ui/avatar';
import { EmptyState } from '@/components/ui/empty-state';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { nombreCompleto, tiempoRelativo } from '@/lib/formato';
import { useAppStore, usePerfil } from '@/store/app-store';
import type { Comentario } from '@/types/models';

export default function PublicacionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const c = useTheme();
  const publicacion = useAppStore((s) => s.publicaciones.find((p) => p.id === id));
  const comentar = useAppStore((s) => s.comentar);

  if (!publicacion) {
    return <EmptyState icono="comentar" titulo="Esta publicación ya no está disponible" />;
  }

  return (
    <KeyboardAvoidingView
      style={[styles.flex, { backgroundColor: c.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 100 : 0}>
      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.contenido}
        keyboardShouldPersistTaps="handled">
        <PostCard publicacion={publicacion} enDetalle />
        <ThemedText type="smallBold" themeColor="textSecondary">
          {publicacion.comentarios.length
            ? `COMENTARIOS (${publicacion.comentarios.length})`
            : 'Sé la primera persona en comentar'}
        </ThemedText>
        {publicacion.comentarios.map((comentario) => (
          <FilaComentario key={comentario.id} comentario={comentario} />
        ))}
      </ScrollView>
      <MessageBar
        placeholder="Escribí un comentario…"
        onEnviar={(texto) => comentar(publicacion.id, texto)}
      />
    </KeyboardAvoidingView>
  );
}

function FilaComentario({ comentario }: { comentario: Comentario }) {
  const c = useTheme();
  const autor = usePerfil(comentario.autorId);
  if (!autor) return null;

  return (
    <View style={styles.comentario}>
      <Link href={{ pathname: '/usuario/[id]', params: { id: autor.id } }} asChild>
        <Pressable
          accessibilityRole="link"
          accessibilityLabel={`Perfil de ${nombreCompleto(autor)}`}>
          <Avatar persona={autor} size={32} />
        </Pressable>
      </Link>
      <View style={[styles.burbuja, { backgroundColor: c.card, borderColor: c.border }]}>
        <ThemedText type="smallBold">{nombreCompleto(autor)}</ThemedText>
        <ThemedText type="small">{comentario.texto}</ThemedText>
        <ThemedText type="caption" themeColor="textSecondary">
          {tiempoRelativo(comentario.creadoEn)}
        </ThemedText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  contenido: {
    padding: Spacing.three,
    gap: Spacing.three,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  comentario: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.two,
  },
  burbuja: {
    flex: 1,
    borderWidth: 1,
    borderRadius: Radius.medium,
    padding: Spacing.two,
    paddingHorizontal: Spacing.three,
    gap: Spacing.half,
  },
});
