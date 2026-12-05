import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { Icon, type NombreIcono } from './icon';

type Props = {
  icono: NombreIcono;
  titulo: string;
  descripcion?: string;
  children?: React.ReactNode;
};

export function EmptyState({ icono, titulo, descripcion, children }: Props) {
  const c = useTheme();
  return (
    <View style={styles.contenedor}>
      <Icon nombre={icono} color={c.textSecondary} size={36} />
      <ThemedText type="defaultBold" style={styles.centrado}>
        {titulo}
      </ThemedText>
      {descripcion ? (
        <ThemedText type="small" themeColor="textSecondary" style={styles.centrado}>
          {descripcion}
        </ThemedText>
      ) : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: {
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.five,
    paddingHorizontal: Spacing.four,
  },
  centrado: {
    textAlign: 'center',
  },
});
