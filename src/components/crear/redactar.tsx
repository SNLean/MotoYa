import { Image } from 'expo-image';
import { useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';

import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Icon, type NombreIcono } from '@/components/ui/icon';
import { ThemedText } from '@/components/themed-text';
import { Fuentes, MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { avisarError } from '@/lib/avisos';
import { guardarBorrador, leerBorrador } from '@/lib/borrador-publicacion';
import { primerNombre } from '@/lib/formato';
import { agregarFotos, lugaresLibres, MAX_FOTOS, quitarFoto } from '@/lib/fotos';
import {
  elegirDeLaGaleria,
  ErrorFotos,
  guardarFotos,
  sacarFoto,
  uriDeFoto,
} from '@/lib/fotos-del-telefono';
import { vibrarExito } from '@/lib/vibracion';
import { useAppStore } from '@/store/app-store';
import type { MiPerfil } from '@/types/models';

const MAXIMO = 1000;
/** El contador aparece recién cuando queda poco lugar. */
const AVISAR_DESDE = 900;
const FOTO = 120;
/** En la vista web el campo no dibuja el contorno de foco del navegador. */
const SIN_CONTORNO = Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null;

type Props = {
  yo: MiPerfil;
  alPublicar: () => void;
};

/** Texto y fotos para el muro. El borrador se conserva al cambiar de modo o al salir. */
export function Redactar({ yo, alPublicar }: Props) {
  const c = useTheme();
  const [inicial] = useState(() => leerBorrador(yo.id));
  const [texto, setTexto] = useState(inicial.texto);
  const [fotos, setFotos] = useState(inicial.fotos);
  // La ruta a medio armar es del otro modo: acá solo se conserva.
  const ruta = inicial.ruta;
  const [cargando, setCargando] = useState<'galeria' | 'camara' | null>(null);
  const [problema, setProblema] = useState<ErrorFotos | null>(null);
  const [enviando, setEnviando] = useState(false);
  const ocupado = useRef(false);

  useEffect(() => {
    guardarBorrador(yo.id, { texto, fotos, ruta });
  }, [yo.id, texto, fotos, ruta]);

  const contenido = texto.trim();
  const libres = lugaresLibres(fotos);
  const puedePublicar = cargando === null && !!contenido;

  async function sumar(origen: 'galeria' | 'camara') {
    if (cargando) return;
    setProblema(null);
    setCargando(origen);
    try {
      const nuevas =
        origen === 'galeria'
          ? await elegirDeLaGaleria(libres)
          : [await sacarFoto()].filter((f): f is string => f !== null);
      if (nuevas.length > 0) setFotos((antes) => agregarFotos(antes, nuevas));
    } catch (e) {
      setProblema(e instanceof ErrorFotos ? e : new ErrorFotos('No pudimos sumar la foto.'));
    } finally {
      setCargando(null);
    }
  }

  async function enviar() {
    if (ocupado.current || !puedePublicar) return;
    ocupado.current = true;
    setEnviando(true);
    try {
      const guardadas = fotos.length ? await guardarFotos(fotos, yo.id) : [];
      setFotos(guardadas);
      const store = useAppStore.getState();
      if (store.yo?.id !== yo.id) return;
      await store.publicar(contenido, guardadas);
      // Lo del otro modo sigue esperando: solo se limpia lo que se publicó.
      guardarBorrador(yo.id, { texto: '', fotos: [], ruta });
      vibrarExito();
      alPublicar();
    } catch (error) {
      avisarError(error);
    } finally {
      ocupado.current = false;
      setEnviando(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={[styles.flex, { backgroundColor: c.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.contenido}
        keyboardShouldPersistTaps="handled">
        <View style={styles.ancho}>
          <View style={styles.autor}>
            <Avatar persona={yo} />
            <ThemedText type="defaultBold" style={styles.flex} numberOfLines={1}>
              {yo.nombreCompleto}
            </ThemedText>
          </View>
          <TextInput
            accessibilityLabel="Escribir una publicación"
            placeholder={`¿Qué andás pensando, ${primerNombre(yo)}?`}
            placeholderTextColor={c.textSecondary}
            value={texto}
            editable={!enviando}
            onChangeText={setTexto}
            multiline
            maxLength={MAXIMO}
            textAlignVertical="top"
            style={[styles.texto, { color: c.text }, SIN_CONTORNO]}
          />

          {fotos.length > 0 && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.fotos}>
              {fotos.map((foto, i) => (
                <View key={foto} style={[styles.foto, { backgroundColor: c.backgroundElement }]}>
                  <Image
                    source={{ uri: uriDeFoto(foto) }}
                    style={styles.flex}
                    contentFit="cover"
                    accessibilityLabel={`Foto ${i + 1}`}
                  />
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Sacar la foto ${i + 1}`}
                    disabled={enviando}
                    onPress={() => setFotos(quitarFoto(fotos, i))}
                    style={styles.sacar}>
                    <View style={[styles.cruz, { backgroundColor: c.text }]}>
                      <Icon nombre="cerrar" size={14} color={c.background} />
                    </View>
                  </Pressable>
                </View>
              ))}
            </ScrollView>
          )}

          {problema && (
            <View style={styles.problema}>
              <ThemedText type="small" themeColor="danger" accessibilityLiveRegion="polite">
                {problema.message}
              </ThemedText>
              {problema.motivo === 'sin-permiso' && (
                <Button
                  titulo="Abrir ajustes"
                  variante="texto"
                  compacto
                  onPress={() => Linking.openSettings()}
                />
              )}
            </View>
          )}
        </View>
      </ScrollView>

      <View style={[styles.pie, { borderTopColor: c.border }]}>
        <View style={styles.barra} pointerEvents={enviando ? 'none' : 'auto'}>
          <Adjuntar
            icono="galeria"
            etiqueta="Sumar fotos de la galería"
            deshabilitado={libres === 0 || cargando !== null}
            onPress={() => sumar('galeria')}
          />
          <Adjuntar
            icono="camara"
            etiqueta="Sacar una foto"
            deshabilitado={libres === 0 || cargando !== null}
            onPress={() => sumar('camara')}
          />
          <View style={styles.flex} />
          {fotos.length > 0 && (
            <ThemedText type="small" themeColor="textSecondary" style={styles.cuenta}>
              {fotos.length} de {MAX_FOTOS}
            </ThemedText>
          )}
          {texto.length >= AVISAR_DESDE && (
            <ThemedText
              type="small"
              themeColor={texto.length >= MAXIMO ? 'danger' : 'textSecondary'}
              style={styles.cuenta}>
              {MAXIMO - texto.length}
            </ThemedText>
          )}
          <Button
            titulo="Publicar"
            compacto
            cargando={enviando}
            deshabilitado={!puedePublicar}
            onPress={enviar}
            style={styles.publicar}
          />
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

function Adjuntar({
  icono,
  etiqueta,
  deshabilitado,
  onPress,
}: {
  icono: NombreIcono;
  etiqueta: string;
  deshabilitado: boolean;
  onPress: () => void;
}) {
  const c = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={etiqueta}
      accessibilityState={{ disabled: deshabilitado }}
      disabled={deshabilitado}
      onPress={onPress}
      style={({ pressed }) => [
        styles.adjuntar,
        pressed && { backgroundColor: c.backgroundElement },
        deshabilitado && styles.apagado,
      ]}>
      <Icon nombre={icono} size={24} color={c.primary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  contenido: { padding: Spacing.three, paddingBottom: Spacing.five, flexGrow: 1 },
  ancho: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', gap: Spacing.three },
  autor: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  texto: {
    minHeight: 120,
    padding: 0,
    fontFamily: Fuentes.regular,
    fontSize: 19,
    lineHeight: 26,
  },
  fotos: { gap: Spacing.two },
  foto: { width: FOTO, height: FOTO, borderRadius: Radius.medium, overflow: 'hidden' },
  sacar: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: 44,
    height: 44,
    alignItems: 'flex-end',
    padding: 6,
  },
  cruz: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  problema: { alignItems: 'flex-start', gap: Spacing.one },
  pie: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.two,
  },
  barra: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  adjuntar: {
    width: 48,
    height: 48,
    borderRadius: Radius.medium,
    alignItems: 'center',
    justifyContent: 'center',
  },
  apagado: { opacity: 0.4 },
  cuenta: { marginEnd: Spacing.two, fontVariant: ['tabular-nums'] },
  publicar: { minWidth: 112, marginEnd: Spacing.two },
});
