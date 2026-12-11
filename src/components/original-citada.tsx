import { StyleSheet, View } from 'react-native';
import { GaleriaDeFotos } from '@/components/galeria-de-fotos';
import { ThemedText } from '@/components/themed-text';
import { Avatar } from '@/components/ui/avatar';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { usePerfil } from '@/store/app-store';
import type { Publicacion } from '@/types/models';

export function OriginalCitada({ original, abrir }: { original: Publicacion; abrir?: () => void }) {
  const c = useTheme();
  const autor = usePerfil(original.autorId);
  return (
    <View style={[styles.tarjeta, { borderStartColor: c.primary, backgroundColor: c.background }]}>
      <View style={styles.autor}>
        {autor && <Avatar persona={autor} size={28} />}
        <View style={styles.atribucion}>
          <ThemedText type="caption" themeColor="textSecondary">
            Publicación citada
          </ThemedText>
          {autor && <ThemedText type="smallBold">{autor.nombreCompleto}</ThemedText>}
        </View>
      </View>
      <ThemedText type="small" onPress={abrir}>
        {original.texto}
      </ThemedText>
      {!!original.fotos?.length && (
        <GaleriaDeFotos
          fotos={original.fotos}
          titulo="Fotos de la publicación original"
          alto={200}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  tarjeta: {
    borderStartWidth: 3,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  autor: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  atribucion: { flex: 1 },
});
