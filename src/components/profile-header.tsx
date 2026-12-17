import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Avatar } from '@/components/ui/avatar';
import { Card } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { describirMoto } from '@/lib/formato';
import type { PerfilPublico } from '@/types/models';
import { useAppStore } from '@/store/app-store';

type Props = {
  perfil: PerfilPublico;
  amigos?: number;
  publicaciones?: number;
  children?: React.ReactNode;
};

export function ProfileHeader({ perfil, amigos, publicaciones, children }: Props) {
  const c = useTheme();
  const marca = useAppStore((s) => s.promociones?.find((p) => p.autor === perfil.id)?.marca);

  return (
    <Card style={styles.card}>
      <View style={styles.identidad}>
        <Avatar persona={perfil} size={72} ampliable />
        <View style={styles.textos}>
          <ThemedText type="subtitle">{perfil.nombreCompleto}</ThemedText>
          {marca && (
            <ThemedText type="smallBold" themeColor="primary">
              {marca} · Marca destacada
            </ThemedText>
          )}
          {perfil.ciudad ? (
            <ThemedText type="small" themeColor="textSecondary">
              {perfil.ciudad}
            </ThemedText>
          ) : null}
        </View>
      </View>

      {perfil.bio ? <ThemedText>{perfil.bio}</ThemedText> : null}

      <View style={[styles.moto, { backgroundColor: c.backgroundElement }]}>
        <Icon nombre="moto" color={c.primary} size={20} />
        <ThemedText type="smallBold">
          {perfil.moto ? describirMoto(perfil.moto) : 'Todavía sin moto'}
        </ThemedText>
      </View>

      {amigos !== undefined || publicaciones !== undefined ? (
        <View style={styles.estadisticas}>
          {amigos !== undefined ? (
            <Dato valor={amigos} etiqueta={amigos === 1 ? 'amigo' : 'amigos'} />
          ) : null}
          {publicaciones !== undefined ? (
            <Dato
              valor={publicaciones}
              etiqueta={publicaciones === 1 ? 'publicación' : 'publicaciones'}
            />
          ) : null}
        </View>
      ) : null}

      {children}
    </Card>
  );
}

function Dato({ valor, etiqueta }: { valor: number; etiqueta: string }) {
  return (
    <ThemedText type="small" themeColor="textSecondary">
      <ThemedText type="smallBold">{valor}</ThemedText> {etiqueta}
    </ThemedText>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.three,
  },
  identidad: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  textos: {
    flex: 1,
  },
  moto: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
    borderRadius: 10,
    alignSelf: 'flex-start',
  },
  estadisticas: {
    flexDirection: 'row',
    gap: Spacing.four,
  },
});
