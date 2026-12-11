import { useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { FlatList, StyleSheet, TextInput, View } from 'react-native';

import { PostCard } from '@/components/post-card';
import { SelectorDeFotos } from '@/components/selector-de-fotos';
import { guardarFotos } from '@/lib/fotos-del-telefono';
import { tieneHashtag } from '@/lib/hashtags';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Fuentes, MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { primerNombre } from '@/lib/formato';
import { avisarError } from '@/lib/avisos';
import { cargarMuro } from '@/lib/datos/comunidad';
import { useAppStore } from '@/store/app-store';
import type { MiPerfil } from '@/types/models';

export default function InicioScreen() {
  const yo = useAppStore((s) => s.yo);
  const publicaciones = useAppStore((s) => s.publicaciones);
  const { etiqueta } = useLocalSearchParams<{ etiqueta?: string }>();
  const router = useRouter();
  const [actualizando, setActualizando] = useState(false);
  const cargaEnCurso = useRef(false);
  async function actualizar() {
    if (cargaEnCurso.current) return;
    cargaEnCurso.current = true;
    setActualizando(true);
    try {
      await cargarMuro();
    } catch (error) {
      avisarError(error);
    } finally {
      cargaEnCurso.current = false;
      setActualizando(false);
    }
  }
  if (!yo) return null;

  return (
    <FlatList
      refreshing={actualizando}
      onRefresh={actualizar}
      alwaysBounceVertical
      data={etiqueta ? publicaciones.filter((p) => tieneHashtag(p.texto, etiqueta)) : publicaciones}
      keyExtractor={(p) => p.id}
      renderItem={({ item }) => <PostCard publicacion={item} />}
      ListHeaderComponent={
        <View style={{ gap: Spacing.two }}>
          <Composer yo={yo} />
          {etiqueta && (
            <Button
              titulo={`${etiqueta} · Ver todo el muro`}
              onPress={() => router.setParams({ etiqueta: undefined })}
            />
          )}
        </View>
      }
      ListEmptyComponent={
        <EmptyState
          icono="inicio"
          titulo={etiqueta ? `Sin publicaciones con ${etiqueta}` : 'Está tranqui el muro'}
          descripcion="Contá por dónde anduviste y arrancá la ronda."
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
  const [fotos, setFotos] = useState<string[]>([]);
  const [adjuntar, setAdjuntar] = useState(false);
  const [eligiendo, setEligiendo] = useState(false);
  const ocupado = useRef(false);

  const [enviando, setEnviando] = useState(false);

  // El texto queda escrito hasta que la publicación se guardó.
  const enviar = async () => {
    if (ocupado.current || eligiendo || !texto.trim()) return;
    ocupado.current = true;
    setEnviando(true);
    try {
      const guardadas = fotos.length ? await guardarFotos(fotos, yo.id) : [];
      setFotos(guardadas);
      await publicar(texto, guardadas);
      setTexto('');
      setFotos([]);
      setAdjuntar(false);
    } catch (error) {
      avisarError(error);
    } finally {
      ocupado.current = false;
      setEnviando(false);
    }
  };

  return (
    <Card>
      <View style={styles.composer}>
        <Avatar persona={yo} />
        <TextInput
          accessibilityLabel="Escribir una publicación"
          placeholder={`¿Qué andás pensando, ${primerNombre(yo)}? Sumá un #tema`}
          placeholderTextColor={c.textSecondary}
          value={texto}
          editable={!enviando}
          onChangeText={setTexto}
          multiline
          maxLength={1000}
          style={[styles.input, { color: c.text, backgroundColor: c.backgroundElement }]}
        />
      </View>
      {adjuntar ? (
        <View pointerEvents={enviando ? 'none' : 'auto'}>
          <SelectorDeFotos fotos={fotos} onCambiar={setFotos} onOcupado={setEligiendo} />
        </View>
      ) : (
        <Button titulo="Agregar fotos" compacto onPress={() => setAdjuntar(true)} />
      )}
      {texto.trim() ? (
        <Button
          titulo="Subilo"
          icono="enviar"
          compacto
          cargando={enviando}
          deshabilitado={eligiendo}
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
    fontFamily: Fuentes.regular,
    fontSize: 16,
  },
  publicar: {
    alignSelf: 'flex-end',
  },
});
