import { useRef, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { OriginalCitada } from '@/components/original-citada';
import { RutaAdjunta } from '@/components/ruta-adjunta';
import { SelectorDeFotos } from '@/components/selector-de-fotos';
import { ThemedText } from '@/components/themed-text';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Fuentes, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { avisarError } from '@/lib/avisos';
import { primerNombre } from '@/lib/formato';
import { guardarFotos } from '@/lib/fotos-del-telefono';
import type { RutaCompartida } from '@/lib/ruta-compartida';
import { useAppStore } from '@/store/app-store';
import type { MiPerfil, Publicacion } from '@/types/models';

export function Composer({
  yo,
  original,
  ruta,
  elegirRuta,
  quitarRuta,
  alPublicar,
}: {
  yo: MiPerfil;
  original?: Publicacion;
  ruta?: RutaCompartida;
  elegirRuta?: () => void;
  quitarRuta?: () => void;
  alPublicar?: () => void;
}) {
  const c = useTheme();
  const descripcion = ruta
    ? `De ${ruta.paradas[0].nombre} a ${ruta.paradas[ruta.paradas.length - 1].nombre}`
    : '';
  const [texto, setTexto] = useState(descripcion);
  const contenido = texto.trim() || descripcion;
  const [fotos, setFotos] = useState<string[]>([]);
  const [eligiendo, setEligiendo] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const ocupado = useRef(false);
  const soloRuta = !!ruta || !!original?.ruta;

  async function enviar() {
    if (ocupado.current || eligiendo || !contenido) return;
    ocupado.current = true;
    setEnviando(true);
    try {
      const guardadas = !soloRuta && fotos.length ? await guardarFotos(fotos, yo.id) : [];
      setFotos(guardadas);
      const store = useAppStore.getState();
      if (store.yo?.id !== yo.id) return;
      if (original) await store.compartir(original.id, texto, guardadas);
      else await store.publicar(contenido, guardadas, ruta);
      setTexto('');
      setFotos([]);
      alPublicar?.();
    } catch (error) {
      avisarError(error);
    } finally {
      ocupado.current = false;
      setEnviando(false);
    }
  }

  const publicar = (
    <Button
      titulo="Subilo"
      compacto
      cargando={enviando}
      deshabilitado={eligiendo || !contenido}
      onPress={enviar}
      style={styles.publicar}
    />
  );

  return (
    <Card>
      <View style={styles.fila}>
        <Avatar persona={yo} />
        <TextInput
          accessibilityLabel="Escribir una publicación"
          autoFocus={!!original}
          placeholder={descripcion || `¿Qué andás pensando, ${primerNombre(yo)}? Sumá un #tema`}
          placeholderTextColor={c.textSecondary}
          value={texto}
          editable={!enviando}
          onChangeText={setTexto}
          multiline
          maxLength={1000}
          style={[styles.input, { color: c.text, backgroundColor: c.backgroundElement }]}
        />
      </View>
      {ruta && (
        <>
          <RutaAdjunta ruta={ruta} />
          <ThemedText type="smallBold">
            Quienes vean tu publicación podrán ver todo el trayecto, desde el origen hasta el destino.
          </ThemedText>
        </>
      )}
      <View pointerEvents={enviando ? 'none' : 'auto'}>
        {soloRuta ? (
          <View style={[styles.fila, { flexWrap: 'wrap', alignItems: 'center' }]}>
            {elegirRuta && (
              <Button
                compacto
                enBarra
                titulo="Editar ruta"
                variante="texto"
                icono="ruta"
                onPress={elegirRuta}
              />
            )}
            {quitarRuta && (
              <Button
                compacto
                enBarra
                titulo="Quitar ruta"
                variante="texto"
                icono="cerrar"
                onPress={quitarRuta}
              />
            )}
            {publicar}
          </View>
        ) : (
          <SelectorDeFotos
            fotos={fotos}
            onCambiar={setFotos}
            onOcupado={setEligiendo}
            elegirRuta={elegirRuta}
            accionPublicar={publicar}
          />
        )}
      </View>
      {original && <OriginalCitada original={original} />}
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
  publicar: { marginStart: 'auto' },
});
