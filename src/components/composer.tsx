import { useRef, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { OriginalCitada } from '@/components/original-citada';
import { SelectorDeFotos } from '@/components/selector-de-fotos';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Fuentes, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { avisarError } from '@/lib/avisos';
import { primerNombre } from '@/lib/formato';
import { guardarFotos } from '@/lib/fotos-del-telefono';
import { useAppStore } from '@/store/app-store';
import type { MiPerfil, Publicacion } from '@/types/models';

export function Composer({
  yo,
  original,
  alPublicar,
}: {
  yo: MiPerfil;
  original?: Publicacion;
  alPublicar?: () => void;
}) {
  const c = useTheme();
  const [texto, setTexto] = useState('');
  const [fotos, setFotos] = useState<string[]>([]);
  const [adjuntar, setAdjuntar] = useState(false);
  const [eligiendo, setEligiendo] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const ocupado = useRef(false);

  async function enviar() {
    if (ocupado.current || eligiendo || !texto.trim()) return;
    ocupado.current = true;
    setEnviando(true);
    try {
      const guardadas = fotos.length ? await guardarFotos(fotos, yo.id) : [];
      setFotos(guardadas);
      const store = useAppStore.getState();
      if (store.yo?.id !== yo.id) return;
      if (original) await store.compartir(original.id, texto, guardadas);
      else await store.publicar(texto, guardadas);
      setTexto('');
      setFotos([]);
      setAdjuntar(false);
      alPublicar?.();
    } catch (error) {
      avisarError(error);
    } finally {
      ocupado.current = false;
      setEnviando(false);
    }
  }

  return (
    <Card>
      <View style={styles.fila}>
        <Avatar persona={yo} />
        <TextInput
          accessibilityLabel="Escribir una publicación"
          autoFocus={!!original}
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
      {original && <OriginalCitada original={original} />}
      {!!texto.trim() && (
        <Button
          titulo="Subilo"
          icono="enviar"
          compacto
          cargando={enviando}
          deshabilitado={eligiendo}
          onPress={enviar}
          style={styles.publicar}
        />
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  fila: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.two },
  input: {
    flex: 1,
    minHeight: 40,
    borderRadius: Radius.large,
    paddingHorizontal: Spacing.three,
    paddingVertical: 10,
    fontFamily: Fuentes.regular,
    fontSize: 16,
  },
  publicar: { alignSelf: 'flex-end' },
});
