import { Link, useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { ThemedText } from '@/components/themed-text';
import { Avatar } from '@/components/ui/avatar';
import { Card } from '@/components/ui/card';
import { Icon, type NombreIcono } from '@/components/ui/icon';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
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
  const publicaciones = useAppStore((s) => s.publicaciones);
  const alternarMeGusta = conAviso(useAppStore((s) => s.alternarMeGusta));
  const compartir = conAviso(useAppStore((s) => s.compartir));

  const original = publicacion.repostDe
    ? publicaciones.find((p) => p.id === publicacion.repostDe)
    : undefined;
  // Las interacciones de un repost se aplican a la publicación original.
  const objetivo = original ?? publicacion;
  const meGusta = miId ? objetivo.meGusta.includes(miId) : false;
  const vecesCompartida = publicaciones.filter((p) => p.repostDe === objetivo.id).length;
  const irAlDetalle = () =>
    router.push({ pathname: '/publicacion/[id]', params: { id: objetivo.id } });

  return (
    <Card>
      <Encabezado
        autorId={publicacion.autorId}
        fecha={publicacion.creadaEn}
        esRepost={!!original}
      />

      {publicacion.texto ? <ThemedText>{publicacion.texto}</ThemedText> : null}

      {original ? (
        <Pressable
          accessibilityRole="button"
          accessibilityHint="Abre la publicación original"
          onPress={irAlDetalle}
          style={[styles.citada, { borderColor: c.border, backgroundColor: c.background }]}>
          <Encabezado autorId={original.autorId} fecha={original.creadaEn} compacto />
          <ThemedText type="small">{original.texto}</ThemedText>
        </Pressable>
      ) : publicacion.repostDe ? (
        <ThemedText type="small" themeColor="textSecondary">
          La publicación original ya no está disponible.
        </ThemedText>
      ) : null}

      <View style={[styles.acciones, { borderTopColor: c.border }]}>
        <Accion
          icono={meGusta ? 'meGustaActivo' : 'meGusta'}
          texto={String(objetivo.meGusta.length)}
          etiqueta={meGusta ? 'Quitar me gusta' : 'Me gusta'}
          color={meGusta ? c.primary : c.textSecondary}
          latir={!meGusta}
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
          onPress={() => compartir(objetivo.id)}
        />
      </View>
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
        <Avatar persona={autor} size={compacto ? 28 : 40} />
        <View style={styles.encabezadoTexto}>
          <ThemedText type={compacto ? 'smallBold' : 'defaultBold'} numberOfLines={1}>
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
  latir = false,
  onPress,
}: {
  icono: NombreIcono;
  texto: string;
  etiqueta: string;
  color: string;
  /** El ícono late una vez al tocarlo (el «me gusta» cuando se marca, no cuando se desmarca). */
  latir?: boolean;
  onPress?: () => void;
}) {
  const escala = useSharedValue(1);
  const estilo = useAnimatedStyle(() => ({ transform: [{ scale: escala.get() }] }));

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${etiqueta} (${texto})`}
      disabled={!onPress}
      onPress={() => {
        if (latir) {
          escala.set(
            withSequence(
              withTiming(1.25, { duration: 110, easing: Easing.out(Easing.quad) }),
              withTiming(1, { duration: 130, easing: Easing.out(Easing.quad) }),
            ),
          );
        }
        onPress?.();
      }}
      hitSlop={8}
      style={({ pressed }) => [styles.accion, pressed && { opacity: 0.6 }]}>
      <Animated.View style={estilo}>
        <Icon nombre={icono} color={color} size={20} />
      </Animated.View>
      <ThemedText type="smallBold" style={{ color }}>
        {texto}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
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
    justifyContent: 'space-around',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: Spacing.two,
    marginTop: Spacing.one,
  },
  accion: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    minHeight: 36,
    paddingHorizontal: Spacing.two,
  },
});
