import { Link, Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { EtiquetaVendido } from '@/components/articulo-card';
import { FormScreen } from '@/components/form-screen';
import { PrecioArticulo } from '@/components/precio-articulo';
import { GaleriaDeFotos } from '@/components/galeria-de-fotos';
import { ThemedText } from '@/components/themed-text';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Confirmacion } from '@/components/ui/confirmacion';
import { EmptyState } from '@/components/ui/empty-state';
import { Icon } from '@/components/ui/icon';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatearHora, tiempoRelativo } from '@/lib/formato';
import { avisarError, conAviso } from '@/lib/avisos';
import { borrarFotos } from '@/lib/fotos-del-telefono';
import { seBorraEn } from '@/lib/vendidos';
import { vibrarExito } from '@/lib/vibracion';
import { useAppStore, usePerfil } from '@/store/app-store';

export default function ArticuloScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const c = useTheme();
  const router = useRouter();
  const articulo = useAppStore((s) => s.articulos.find((a) => a.id === id));
  const miId = useAppStore((s) => s.yo?.id);
  const abrirChatDirecto = useAppStore((s) => s.abrirChatDirecto);
  const marcarVendido = useAppStore((s) => s.marcarVendido);
  const desmarcarVendido = conAviso(useAppStore((s) => s.desmarcarVendido));
  const borrarArticulo = useAppStore((s) => s.borrarArticulo);
  const [confirmando, setConfirmando] = useState(false);
  const vendedor = usePerfil(articulo?.vendedorId);

  if (!articulo || !vendedor) {
    return <EmptyState icono="market" titulo="Este artículo ya no está disponible" />;
  }

  const esMio = articulo.vendedorId === miId;
  const seBorra = seBorraEn(articulo);
  const borrar = async () => {
    setConfirmando(false);
    try {
      const borrado = await borrarArticulo(articulo.id);
      if (borrado) borrarFotos(borrado.fotos);
      router.back();
    } catch (error) {
      avisarError(error);
    }
  };
  const contactar = async () => {
    try {
      const chatId = await abrirChatDirecto(vendedor.id);
      router.push({ pathname: '/chat/[id]', params: { id: chatId } });
    } catch (error) {
      avisarError(error);
    }
  };

  return (
    <FormScreen
      pie={
        esMio ? (
          seBorra !== null ? (
            <View style={styles.pie}>
              <ThemedText themeColor="textSecondary" style={styles.centrado}>
                Lo marcaste como vendido. Desaparece del Market a las {formatearHora(seBorra)}.
              </ThemedText>
              <Button
                titulo="No se vendió"
                variante="texto"
                compacto
                onPress={() => desmarcarVendido(articulo.id)}
              />
            </View>
          ) : (
            <View style={styles.botones}>
              <Button
                titulo="Editar"
                icono="editar"
                variante="secundario"
                onPress={() => router.push({ pathname: '/vender', params: { id: articulo.id } })}
                style={styles.flex}
              />
              <Button
                titulo="Marcar como vendido"
                icono="checkCirculo"
                onPress={async () => {
                  try {
                    await marcarVendido(articulo.id);
                    vibrarExito();
                  } catch (error) {
                    avisarError(error);
                  }
                }}
                style={styles.vendido}
              />
            </View>
          )
        ) : seBorra !== null ? (
          <ThemedText themeColor="textSecondary" style={styles.centrado}>
            Este artículo ya se vendió.
          </ThemedText>
        ) : (
          <Button titulo="Contactar al vendedor" icono="chats" onPress={contactar} />
        )
      }>
      {esMio ? (
        <Stack.Screen
          options={{
            headerRight: () => (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Borrar artículo"
                hitSlop={10}
                onPress={() => setConfirmando(true)}
                style={({ pressed }) => [styles.tacho, pressed && { opacity: 0.6 }]}>
                <Icon nombre="borrar" color={c.danger} size={22} />
              </Pressable>
            ),
          }}
        />
      ) : null}
      <Confirmacion
        visible={confirmando}
        titulo="¿Borrar este artículo?"
        mensaje="Se borra del Market con sus fotos. No se puede deshacer."
        confirmar="Borrar"
        onConfirmar={borrar}
        onCancelar={() => setConfirmando(false)}
      />
      <GaleriaDeFotos
        fotos={articulo.fotos}
        categoria={articulo.categoria}
        titulo={articulo.titulo}
        alto={260}
      />

      <View style={styles.textos}>
        {seBorra !== null ? <EtiquetaVendido /> : null}
        <PrecioArticulo articulo={articulo} tamano="title" />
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
              <ThemedText type="defaultBold">{vendedor.nombreCompleto}</ThemedText>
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
  pie: {
    gap: Spacing.one,
  },
  tacho: {
    padding: Spacing.one,
  },
  botones: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  vendido: {
    flex: 2,
  },
});
