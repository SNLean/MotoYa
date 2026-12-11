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
import { separarHashtags } from '@/lib/hashtags';
import { Avatar } from '@/components/ui/avatar';
import { OpcionesDePublicacion } from '@/components/opciones-de-publicacion';
import { Card } from '@/components/ui/card';
import { Icon, type NombreIcono } from '@/components/ui/icon';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useToqueDoble } from '@/hooks/use-toque-doble';
import { tiempoRelativo } from '@/lib/formato';
import { vibrarSuave } from '@/lib/vibracion';
import { conAviso } from '@/lib/avisos';
import { useAppStore, usePerfil } from '@/store/app-store';
import type { Publicacion } from '@/types/models';

type Props = {
  publicacion: Publicacion;
  /** En el detalle no hace falta el link a los comentarios. */
  enDetalle?: boolean;
};

export function PostCard({ publicacion, enDetalle = false }: Props) {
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
    <Card style={styles.tarjeta}>
      <View style={styles.filaSuperior}>
        <View style={styles.encabezadoTexto}>
          <Encabezado
            autorId={publicacion.autorId}
            fecha={publicacion.creadaEn}
            esRepost={!!original && !esCita}
          />
        </View>
        {miId && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Opciones de la publicación"
            accessibilityState={{ expanded: menu }}
            onPress={() => setMenu(!menu)}
            style={styles.mas}>
            <ThemedText type="subtitle" themeColor="textSecondary">
              ⋯
            </ThemedText>
          </Pressable>
        )}
      </View>
      {menu && (
        <OpcionesDePublicacion
          publicacion={publicacion}
          cerrar={() => setMenu(false)}
          alRetirar={() => {
            if (enDetalle) router.replace('/(app)/(tabs)');
          }}
        />
      )}

      {publicacion.texto ? (
        <TextoDelMuro texto={publicacion.texto} onPress={() => tocarTexto(darMeGusta)} />
      ) : null}
      {!!publicacion.fotos?.length && (
        <GaleriaDeFotos
          fotos={publicacion.fotos}
          titulo="Fotos de la publicación"
          alto={230}
          onDobleToque={darMeGusta}
        />
      )}

      {original && esCita ? (
        <OriginalCitada
          original={original}
          abrir={() => router.push({ pathname: '/publicacion/[id]', params: { id: original.id } })}
        />
      ) : original ? (
        <Pressable
          accessibilityRole="button"
          accessibilityHint="Abre la publicación original"
          onPress={() => tocarTexto(darMeGusta, irAlDetalle)}
          style={[styles.citada, { borderColor: c.border, backgroundColor: c.background }]}>
          <Encabezado autorId={original.autorId} fecha={original.creadaEn} compacto />
          <TextoDelMuro texto={original.texto} />
        </Pressable>
      ) : publicacion.repostDe ? (
        <ThemedText type="small" themeColor="textSecondary">
          La publicación original ya no está disponible.
        </ThemedText>
      ) : null}

      {!esCita && !!original?.fotos?.length && (
        <GaleriaDeFotos
          fotos={original.fotos}
          titulo="Fotos de la publicación original"
          onDobleToque={darMeGusta}
          alto={230}
        />
      )}
      <View style={[styles.acciones, { borderTopColor: c.border }]}>
        <Accion
          icono={meGusta ? 'meGustaActivo' : 'meGusta'}
          texto={String(objetivo.meGusta.length)}
          etiqueta={meGusta ? 'Quitar me gusta' : 'Me gusta'}
          color={meGusta ? c.danger : c.textSecondary}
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
          color={c.textSecondary}
          onPress={enDetalle ? undefined : irAlDetalle}
        />
        <Accion
          icono="compartir"
          texto={String(vecesCompartida)}
          etiqueta="Compartir en mi muro"
          color={c.textSecondary}
          onPress={() => setCompartiendo(true)}
        />
        <Accion
          icono="privado"
          etiqueta="Enviar por privado"
          color={c.textSecondary}
          onPress={() =>
            router.push({ pathname: '/enviar-publicacion', params: { id: publicacion.id } })
          }
        />
        {guardado !== undefined && (
          <View style={styles.guardar}>
            <Accion
              icono={guardado ? 'guardado' : 'guardar'}
              etiqueta={guardado ? 'Quitar de guardados' : 'Guardar'}
              color={guardado ? c.primary : c.textSecondary}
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
      {compartiendo && (
        <CompartirPublicacion
          original={original ?? publicacion}
          cerrar={() => setCompartiendo(false)}
        />
      )}
    </Card>
  );
}

function Encabezado({
  autorId,
  fecha,
  esRepost = false,
  compacto = false,
}: {
  autorId: string;
  fecha: string;
  esRepost?: boolean;
  compacto?: boolean;
}) {
  const autor = usePerfil(autorId);
  if (!autor) return null;
  const subtitulo = [
    autor.moto ? `${autor.moto.marca} ${autor.moto.modelo}` : 'Sin moto',
    tiempoRelativo(fecha),
  ].join(' · ');

  return (
    <Link href={{ pathname: '/usuario/[id]', params: { id: autor.id } }} asChild>
      <Pressable accessibilityRole="link" style={styles.encabezado}>
        <Avatar persona={autor} size={compacto ? 28 : 36} />
        <View style={styles.encabezadoTexto}>
          <ThemedText type="smallBold" numberOfLines={1}>
            {autor.nombreCompleto}
            {esRepost ? (
              <ThemedText type="small" themeColor="textSecondary">
                {' '}
                compartió
              </ThemedText>
            ) : null}
          </ThemedText>
          <ThemedText type="caption" themeColor="textSecondary" numberOfLines={1}>
            {subtitulo}
          </ThemedText>
        </View>
      </Pressable>
    </Link>
  );
}

function Accion({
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
        <Icon nombre={icono} color={color} size={18} />
      </Animated.View>
      {texto && texto !== '0' && (
        <ThemedText type="small" numberOfLines={1} style={[styles.contador, { color }]}>
          {texto}
        </ThemedText>
      )}
    </Pressable>
  );
}

function TextoDelMuro({ texto, onPress }: { texto: string; onPress?: () => void }) {
  const router = useRouter();
  return (
    <ThemedText style={styles.cuerpo} onPress={onPress} suppressHighlighting>
      {separarHashtags(texto).map((parte, i) =>
        i % 2 ? (
          <ThemedText
            key={i}
            style={styles.cuerpo}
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
  );
}

const styles = StyleSheet.create({
  tarjeta: { gap: Spacing.three, paddingBottom: Spacing.one },
  cuerpo: { fontSize: 17, lineHeight: 25 },
  filaSuperior: { flexDirection: 'row', alignItems: 'center' },
  mas: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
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
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  accion: {
    flexShrink: 1,
    minWidth: 48,
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.one,
  },
  contador: { flexShrink: 1 },
  guardar: { marginStart: 'auto' },
});
