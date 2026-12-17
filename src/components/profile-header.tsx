import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Avatar } from '@/components/ui/avatar';
import { Icon } from '@/components/ui/icon';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { describirMoto } from '@/lib/formato';
import type { PerfilPublico } from '@/types/models';
import { useAppStore } from '@/store/app-store';

type Props = {
  perfil: PerfilPublico;
  /** Sin el dato todavía, se muestra una raya en su lugar. */
  amigos?: number;
  publicaciones?: number;
  alTocarAmigos?: () => void;
  /** Los botones del perfil: van debajo de la presentación, a todo el ancho. */
  children?: React.ReactNode;
};

/** La presentación de una persona: la foto y sus números arriba, quién es debajo. */
export function ProfileHeader({ perfil, amigos, publicaciones, alTocarAmigos, children }: Props) {
  const c = useTheme();
  const marca = useAppStore((s) => s.promociones?.find((p) => p.autor === perfil.id)?.marca);

  return (
    <View style={styles.cabecera}>
      <View style={styles.arriba}>
        <Avatar persona={perfil} size={86} ampliable />
        <View style={styles.numeros}>
          <Dato
            valor={publicaciones}
            etiqueta={publicaciones === 1 ? 'publicación' : 'publicaciones'}
          />
          <Dato
            valor={amigos}
            etiqueta={amigos === 1 ? 'amigo' : 'amigos'}
            onPress={alTocarAmigos}
          />
        </View>
      </View>

      <View style={styles.quien}>
        <ThemedText type="price">{perfil.nombreCompleto}</ThemedText>
        {marca && (
          <ThemedText type="smallBold" themeColor="primary">
            {marca} · Marca destacada
          </ThemedText>
        )}
        <View style={styles.linea}>
          <Icon nombre="moto" color={c.textSecondary} size={18} />
          <ThemedText type="small" themeColor="textSecondary" style={styles.flex}>
            {perfil.moto ? describirMoto(perfil.moto) : 'Todavía sin moto'}
          </ThemedText>
        </View>
        {perfil.ciudad ? (
          <View style={styles.linea}>
            <Icon nombre="origen" color={c.textSecondary} size={18} />
            <ThemedText type="small" themeColor="textSecondary" style={styles.flex}>
              {perfil.ciudad}
            </ThemedText>
          </View>
        ) : null}
        {perfil.bio ? <ThemedText style={styles.bio}>{perfil.bio}</ThemedText> : null}
      </View>

      {children ? <View style={styles.acciones}>{children}</View> : null}
    </View>
  );
}

function Dato({
  valor,
  etiqueta,
  onPress,
}: {
  valor?: number;
  etiqueta: string;
  onPress?: () => void;
}) {
  const contenido = (
    <>
      <ThemedText type="price">{valor ?? '—'}</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {etiqueta}
      </ThemedText>
    </>
  );
  return onPress ? (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${valor ?? 0} ${etiqueta}`}
      onPress={onPress}
      style={styles.dato}>
      {contenido}
    </Pressable>
  ) : (
    <View accessible style={styles.dato}>
      {contenido}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  cabecera: { gap: Spacing.three },
  arriba: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  numeros: { flex: 1, flexDirection: 'row', justifyContent: 'space-evenly' },
  dato: { minHeight: 48, minWidth: 72, alignItems: 'center', justifyContent: 'center' },
  quien: { gap: Spacing.one },
  linea: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  bio: { marginTop: Spacing.one },
  acciones: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
});
