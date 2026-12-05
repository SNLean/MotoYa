import { useState } from 'react';
import { FlatList, StyleSheet, TextInput, View } from 'react-native';

import { PostCard } from '@/components/post-card';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { primerNombre } from '@/lib/formato';
import { useAppStore } from '@/store/app-store';
import type { MiPerfil } from '@/types/models';

export default function InicioScreen() {
  const yo = useAppStore((s) => s.yo);
  const publicaciones = useAppStore((s) => s.publicaciones);
  if (!yo) return null;

  return (
    <FlatList
      data={publicaciones}
      keyExtractor={(p) => p.id}
      renderItem={({ item }) => <PostCard publicacion={item} />}
      ListHeaderComponent={<Composer yo={yo} />}
      ListEmptyComponent={
        <EmptyState
          icono="inicio"
          titulo="Todavía no hay publicaciones"
          descripcion="¡Escribí la primera!"
        />
      }
      contentContainerStyle={styles.lista}
      keyboardShouldPersistTaps="handled"
    />
  );
}

function Composer({ yo }: { yo: MiPerfil }) {
  const c = useTheme();
  const publicar = useAppStore((s) => s.publicar);
  const [texto, setTexto] = useState('');

  const enviar = () => {
    publicar(texto);
    setTexto('');
  };

  return (
    <Card>
      <View style={styles.composer}>
        <Avatar persona={yo} />
        <TextInput
          accessibilityLabel="Escribir una publicación"
          placeholder={`¿Qué andás pensando, ${primerNombre(yo)}?`}
          placeholderTextColor={c.textSecondary}
          value={texto}
          onChangeText={setTexto}
          multiline
          maxLength={1000}
          style={[styles.input, { color: c.text, backgroundColor: c.backgroundElement }]}
        />
      </View>
      {texto.trim() ? (
        <Button
          titulo="Publicar"
          icono="enviar"
          compacto
          onPress={enviar}
          style={styles.publicar}
        />
      ) : null}
    </Card>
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
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.two,
  },
  input: {
    flex: 1,
    minHeight: 40,
    borderRadius: Radius.large,
    paddingHorizontal: Spacing.three,
    paddingTop: 10,
    paddingBottom: 10,
    fontSize: 16,
  },
  publicar: {
    alignSelf: 'flex-end',
  },
});
