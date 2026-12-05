import { Link, useLocalSearchParams, useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { FotoArticulo } from '@/components/articulo-card';
import { FormScreen } from '@/components/form-screen';
import { ThemedText } from '@/components/themed-text';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Icon } from '@/components/ui/icon';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatearPrecio, nombreCompleto, tiempoRelativo } from '@/lib/formato';
import { useAppStore, usePerfil } from '@/store/app-store';

export default function ArticuloScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const c = useTheme();
  const router = useRouter();
  const articulo = useAppStore((s) => s.articulos.find((a) => a.id === id));
  const miId = useAppStore((s) => s.yo?.id);
  const abrirChatDirecto = useAppStore((s) => s.abrirChatDirecto);
  const vendedor = usePerfil(articulo?.vendedorId);

  if (!articulo || !vendedor) {
    return <EmptyState icono="market" titulo="Este artículo ya no está disponible" />;
  }

  const esMio = articulo.vendedorId === miId;
  const contactar = () => {
    const chatId = abrirChatDirecto(vendedor.id);
    router.push({ pathname: '/chat/[id]', params: { id: chatId } });
  };

  return (
    <FormScreen
      pie={
        esMio ? (
          <ThemedText themeColor="textSecondary" style={styles.centrado}>
            Esta es tu publicación. Los interesados te van a escribir por chat.
          </ThemedText>
        ) : (
          <Button titulo="Contactar al vendedor" icono="chats" onPress={contactar} />
        )
      }>
      <View style={styles.foto}>
        <FotoArticulo categoria={articulo.categoria} alto={220} />
      </View>

      <View style={styles.textos}>
        <ThemedText type="title">{formatearPrecio(articulo.precio)}</ThemedText>
        <ThemedText type="subtitle">{articulo.titulo}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Publicado {tiempoRelativo(articulo.creadoEn)}
        </ThemedText>
      </View>

      <View style={styles.etiquetas}>
        <Etiqueta texto={articulo.estado} />
        <Etiqueta texto={articulo.categoria} />
        <View style={styles.ubicacion}>
          <Icon nombre="origen" color={c.textSecondary} size={16} />
          <ThemedText type="small" themeColor="textSecondary">
            {articulo.ubicacion}
          </ThemedText>
        </View>
      </View>

      <Card>
        <ThemedText type="smallBold">Descripción</ThemedText>
        <ThemedText>{articulo.descripcion || 'Sin descripción.'}</ThemedText>
      </Card>

      <Link href={{ pathname: '/usuario/[id]', params: { id: vendedor.id } }} asChild>
        <Pressable accessibilityRole="link">
          <Card style={styles.vendedor}>
            <Avatar persona={vendedor} size={44} />
            <View style={styles.flex}>
              <ThemedText type="caption" themeColor="textSecondary">
                VENDE
              </ThemedText>
              <ThemedText type="defaultBold">{nombreCompleto(vendedor)}</ThemedText>
            </View>
            <Icon nombre="siguiente" color={c.textSecondary} size={18} />
          </Card>
        </Pressable>
      </Link>
    </FormScreen>
  );
}

function Etiqueta({ texto }: { texto: string }) {
  const c = useTheme();
  return (
    <View style={[styles.etiqueta, { backgroundColor: c.backgroundElement }]}>
      <ThemedText type="caption">{texto}</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  foto: {
    borderRadius: Radius.medium,
    overflow: 'hidden',
  },
  textos: {
    gap: Spacing.one,
  },
  etiquetas: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: Spacing.two,
  },
  etiqueta: {
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.half,
    borderRadius: Radius.pill,
  },
  ubicacion: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
  },
  vendedor: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  centrado: {
    textAlign: 'center',
  },
});
