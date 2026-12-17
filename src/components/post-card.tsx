import { Link, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  useReducedMotion,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { ThemedText } from '@/components/themed-text';
import { GaleriaDeFotos } from '@/components/galeria-de-fotos';
import { CompartirPublicacion } from '@/components/compartir-publicacion';
import { OriginalCitada } from '@/components/original-citada';
import { RutaAdjunta } from '@/components/ruta-adjunta';
import { separarHashtags } from '@/lib/hashtags';
import { Avatar } from '@/components/ui/avatar';
import { OpcionesDePublicacion } from '@/components/opciones-de-publicacion';
import { Icon, type NombreIcono } from '@/components/ui/icon';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useToqueDoble } from '@/hooks/use-toque-doble';
import { tiempoRelativo } from '@/lib/formato';
import { vibrarSuave } from '@/lib/vibracion';
import { conAviso } from '@/lib/avisos';
import { registrarPromocion } from '@/hooks/use-promociones';
import { useAppStore, usePerfil } from '@/store/app-store';
import type { Publicacion } from '@/types/models';

type Props = {
  publicacion: Publicacion;
  marca?: string;
  alOcultarAnuncio?: () => void;
  /** En el detalle no hace falta el link a los comentarios. */
  enDetalle?: boolean;
};

export function PostCard({ publicacion, marca, alOcultarAnuncio, enDetalle = false }: Props) {
  const c = useTheme();
  const router = useRouter();
  const miId = useAppStore((s) => s.yo?.id);
  const [menu, setMenu] = useState(false);
  const publicaciones = useAppStore((s) => s.publicaciones);
  const alternarMeGusta = conAviso(useAppStore((s) => s.alternarMeGusta));
  const [compartiendo, setCompartiendo] = useState(false);
  const guardado = useAppStore((s) => s.guardados?.includes(publicacion.id));
  const [guardando, setGuardando] = useState(false);

  const original = publicacion.repostDe
    ? publicaciones.find((p) => p.id === publicacion.repostDe)
    : undefined;
  // Las interacciones de un repost se aplican a la publicación original.
  const esCita = !!publicacion.repostDe && !!publicacion.texto;
  const objetivo = esCita ? publicacion : (original ?? publicacion);
  const autor = usePerfil(objetivo.autorId);
  const fotos = objetivo.fotos ?? [];
  const conFoto = fotos.length > 0;
  const conMultimedia = conFoto || !!objetivo.ruta;
  const repost = !!original && !esCita;
  const meGusta = miId ? objetivo.meGusta.includes(miId) : false;
  const tocarTexto = useToqueDoble();
  const darMeGusta = () => {
    if (miId && !meGusta) {
      vibrarSuave();
      alternarMeGusta(objetivo.id);
    }
  };
  const vecesCompartida = publicaciones.filter((p) => p.repostDe === objetivo.id).length;
  const irAlDetalle = () =>
    router.push({ pathname: '/publicacion/[id]', params: { id: objetivo.id } });

  return (
    <View style={styles.publicacion}>
      <View style={styles.filaSuperior}>
        <View style={styles.encabezadoTexto}>
          <Encabezado
            autorId={publicacion.autorId}
            fecha={publicacion.creadaEn}
            esRepost={repost}
            conFoto={conMultimedia}
            marca={marca}
            alAbrir={marca ? () => registrarPromocion(publicacion.id, true) : undefined}
          />
        </View>
        {miId && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Opciones de la publicación"
            accessibilityState={{ expanded: menu }}
            onPress={() => setMenu(!menu)}
            style={styles.mas}>
            <View style={[styles.lineaMenu, { backgroundColor: c.text }]} />
            <View style={[styles.lineaMenu, { backgroundColor: c.text, width: 13 }]} />
          </Pressable>
        )}
      </View>
      {conFoto && (
        <View style={styles.multimedia}>
          <GaleriaDeFotos
            key={fotos[0]}
            fotos={fotos}
            titulo={repost ? 'Fotos de la publicación original' : 'Fotos de la publicación'}
            alto="muro"
            onDobleToque={darMeGusta}
          />
        </View>
      )}
      {menu && (
        <OpcionesDePublicacion
          alOcultarAnuncio={alOcultarAnuncio}
          publicacion={publicacion}
          cerrar={() => setMenu(false)}
          alRetirar={() => {
            if (enDetalle) router.replace('/(app)/(tabs)');
          }}
        />
      )}

      {!conMultimedia && publicacion.texto ? (
        <TextoDelMuro texto={publicacion.texto} onPress={() => tocarTexto(darMeGusta)} />
      ) : null}

      {original && esCita ? (
        <OriginalCitada
          original={original}
          abrir={() => router.push({ pathname: '/publicacion/[id]', params: { id: original.id } })}
        />
      ) : original && !conMultimedia ? (
        <Pressable
          accessibilityRole="button"
          accessibilityHint="Abre la publicación original"
          onPress={() => tocarTexto(darMeGusta, irAlDetalle)}
          style={[styles.citada, { borderColor: c.border, backgroundColor: c.background }]}>
          <Encabezado autorId={original.autorId} fecha={original.creadaEn} compacto />
          <TextoDelMuro texto={original.texto} />
        </Pressable>
      ) : publicacion.repostDe && !original ? (
        <ThemedText type="small" themeColor="textSecondary">
          La publicación original ya no está disponible.
        </ThemedText>
      ) : null}

      {objetivo.ruta && <RutaAdjunta ruta={objetivo.ruta} publicacionId={objetivo.id} enMuro />}
      <View style={styles.acciones}>
        <Accion
          icono={meGusta ? 'meGustaActivo' : 'meGusta'}
          texto={String(objetivo.meGusta.length)}
          etiqueta={meGusta ? 'Quitar me gusta' : 'Me gusta'}
          color={meGusta ? c.danger : c.text}
          marcado={meGusta}
          onPress={() => {
            if (!meGusta) vibrarSuave();
            alternarMeGusta(objetivo.id);
          }}
        />
        <Accion
          icono="comentar"
          texto={String(objetivo.comentarios.length)}
          etiqueta="Comentar"
          color={c.text}
          onPress={enDetalle ? undefined : irAlDetalle}
        />
        <Accion
          icono="compartir"
          texto={String(vecesCompartida)}
          etiqueta="Compartir en mi muro"
          color={c.text}
          onPress={() => setCompartiendo(true)}
        />
        <Accion
          icono="privado"
          etiqueta="Enviar por privado"
          color={c.text}
          onPress={() =>
            router.push({ pathname: '/enviar-publicacion', params: { id: publicacion.id } })
          }
        />
        {guardado !== undefined && (
          <View style={styles.guardar}>
            <Accion
              icono={guardado ? 'guardado' : 'guardar'}
              etiqueta={guardado ? 'Quitar de guardados' : 'Guardar'}
              color={guardado ? c.primary : c.text}
              onPress={
                guardando
                  ? undefined
                  : conAviso(async () => {
                      setGuardando(true);
                      try {
                        await useAppStore.getState().marcarGuardado(publicacion.id, !guardado);
                      } finally {
                        setGuardando(false);
                      }
                    })
              }
            />
          </View>
        )}
      </View>
      {conMultimedia && (
        <>
          {(objetivo.texto || repost) && (
            <TextoDelMuro
              texto={objetivo.texto}
              autor={autor}
              resumir={!enDetalle}
              onPress={() => tocarTexto(darMeGusta, enDetalle ? undefined : irAlDetalle)}
            />
          )}
          <ThemedText type="caption" themeColor="textSecondary">
            {tiempoRelativo(objetivo.creadaEn)}
          </ThemedText>
        </>
      )}
      {compartiendo && (
        <CompartirPublicacion
          original={original ?? publicacion}
          cerrar={() => setCompartiendo(false)}
        />
      )}
    </View>
  );
}

function Encabezado({
  conFoto,
  marca,
  alAbrir,
  autorId,
  fecha,
  esRepost = false,
  compacto = false,
}: {
  autorId: string;
  fecha: string;
  esRepost?: boolean;
  compacto?: boolean;
  conFoto?: boolean;
  marca?: string;
  alAbrir?: () => void;
}) {
  const autor = usePerfil(autorId);
  if (!autor) return null;
  const moto = autor.moto ? `${autor.moto.marca} ${autor.moto.modelo}` : undefined;
  const subtitulo = marca
    ? 'Publicidad'
    : conFoto
      ? (moto ?? autor.ciudad)
      : [moto, tiempoRelativo(fecha)].filter(Boolean).join(' · ');

  return (
    <Link href={{ pathname: '/usuario/[id]', params: { id: autor.id } }} asChild>
      <Pressable accessibilityRole="link" style={styles.encabezado} onPress={alAbrir}>
        <Avatar persona={autor} size={compacto ? 28 : 36} />
        <View style={styles.encabezadoTexto}>
          <ThemedText type="smallBold" numberOfLines={1}>
            {marca ?? autor.nombreCompleto}
            {esRepost ? (
              <ThemedText type="small" themeColor="textSecondary">
                {' '}
                compartió
              </ThemedText>
            ) : null}
          </ThemedText>
          {subtitulo && (
            <ThemedText type="caption" themeColor="textSecondary" numberOfLines={1}>
              {subtitulo}
            </ThemedText>
          )}
        </View>
      </Pressable>
    </Link>
  );
}

export function Accion({
  icono,
  texto,
  etiqueta,
  color,
  marcado = false,
  onPress,
}: {
  icono: NombreIcono;
  texto?: string;
  etiqueta: string;
  color: string;
  marcado?: boolean;
  onPress?: () => void;
}) {
  const escala = useSharedValue(1);
  const anterior = useRef(marcado);
  const reducirMovimiento = useReducedMotion();
  useEffect(() => {
    if (marcado && !anterior.current && !reducirMovimiento) {
      escala.set(
        withSequence(
          withTiming(1.18, { duration: 100, easing: Easing.out(Easing.quad) }),
          withTiming(1, { duration: 140, easing: Easing.out(Easing.quad) }),
        ),
      );
    }
    anterior.current = marcado;
  }, [escala, marcado, reducirMovimiento]);
  const estilo = useAnimatedStyle(() => ({ transform: [{ scale: escala.get() }] }));

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={texto ? `${etiqueta} (${texto})` : etiqueta}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [styles.accion, pressed && { opacity: 0.6 }]}>
      <Animated.View style={estilo}>
        <Icon nombre={icono} color={color} size={24} />
      </Animated.View>
      {texto && texto !== '0' && (
        <ThemedText type="smallBold" numberOfLines={1} style={[styles.contador, { color }]}>
          {texto}
        </ThemedText>
      )}
    </Pressable>
  );
}

export function TextoDelMuro({
  texto,
  marca,
  onPress,
  autor,
  resumir,
}: {
  texto: string;
  marca?: string;
  onPress?: () => void;
  autor?: ReturnType<typeof usePerfil>;
  resumir?: boolean;
}) {
  const router = useRouter();
  const [expandido, expandir] = useState(false);
  const [largo, medir] = useState(false);
  const corto = resumir && !expandido && largo;
  return (
    <View style={styles.descripcion}>
      <ThemedText
        style={[styles.cuerpo, (autor || marca) && styles.pie]}
        onPress={onPress}
        suppressHighlighting
        numberOfLines={corto ? 2 : undefined}
        onTextLayout={resumir && !largo ? (e) => medir(e.nativeEvent.lines.length > 2) : undefined}>
        {!!marca && (
          <ThemedText type="smallBold" style={styles.pie}>
            {marca}{' '}
          </ThemedText>
        )}
        {autor && (
          <ThemedText
            type="smallBold"
            accessibilityRole="link"
            onPress={(e) => {
              e.stopPropagation();
              router.push({ pathname: '/usuario/[id]', params: { id: autor.id } });
            }}>
            {autor.nombreCompleto}{' '}
          </ThemedText>
        )}
        {separarHashtags(texto).map((parte, i) =>
          i % 2 ? (
            <ThemedText
              key={i}
              style={autor || marca ? styles.pie : styles.cuerpo}
              themeColor="primary"
              accessibilityRole="link"
              onPress={(e) => {
                e.stopPropagation();
                router.navigate({ pathname: '/(app)/(tabs)', params: { etiqueta: parte } });
              }}>
              {parte}
            </ThemedText>
          ) : (
            parte
          ),
        )}
      </ThemedText>
      {corto && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Ver descripción completa"
          hitSlop={6}
          onPress={() => expandir(true)}>
          <ThemedText type="small" themeColor="textSecondary">
            más
          </ThemedText>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  publicacion: { gap: Spacing.one, paddingBottom: Spacing.two },
  multimedia: { marginHorizontal: -Spacing.three },
  descripcion: { flexDirection: 'row', alignItems: 'flex-end', gap: Spacing.one },
  pie: { fontSize: 15, lineHeight: 21 },
  cuerpo: { fontSize: 17, lineHeight: 25, flexShrink: 1 },
  filaSuperior: { flexDirection: 'row', alignItems: 'center', marginHorizontal: -Spacing.two },
  mas: {
    minWidth: 44,
    minHeight: 44,
    paddingLeft: Spacing.three,
    gap: 5,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  lineaMenu: { width: 20, height: 2, borderRadius: 1 },
  encabezado: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  encabezadoTexto: {
    flex: 1,
  },
  citada: {
    borderWidth: 1,
    borderRadius: Radius.small,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  acciones: {
    flexDirection: 'row',
    gap: Spacing.two,
    marginHorizontal: -Spacing.two,
  },
  accion: {
    flexShrink: 1,
    minWidth: 44,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.one,
  },
  contador: { flexShrink: 1 },
  guardar: { marginStart: 'auto' },
});
