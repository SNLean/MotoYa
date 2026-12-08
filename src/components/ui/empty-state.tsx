import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { Icon, type NombreIcono } from './icon';

type Props = {
  icono: NombreIcono;
  titulo: string;
  /** Una frase que invita a hacer algo; no se lamenta. */
  descripcion?: string;
  children?: React.ReactNode;
};

export function EmptyState({ icono, titulo, descripcion, children }: Props) {
  const c = useTheme();
  return (
    <View style={styles.contenedor}>
      <View style={[styles.icono, { backgroundColor: c.primarySoft }]}>
        <Icon nombre={icono} color={c.onPrimarySoft} size={28} />
      </View>
      <ThemedText type="subtitle" style={styles.centrado}>
        {titulo}
      </ThemedText>
      {descripcion ? (
        <ThemedText themeColor="textSecondary" style={[styles.centrado, styles.descripcion]}>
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
  icono: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.one,
  },
  centrado: {
    textAlign: 'center',
  },
  descripcion: {
    maxWidth: 340,
  },
});
