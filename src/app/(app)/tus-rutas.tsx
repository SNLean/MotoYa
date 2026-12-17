import { router } from 'expo-router';
import { useMemo } from 'react';
import { FlatList } from 'react-native';

import { RutaAdjunta } from '@/components/ruta-adjunta';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { rutasGuardadas } from '@/lib/ruta-compartida';
import { useAppStore } from '@/store/app-store';

export default function TusRutasScreen() {
  const ids = useAppStore((s) => s.guardados);
  const publicaciones = useAppStore((s) => s.publicaciones);
  const rutas = useMemo(() => rutasGuardadas(ids ?? [], publicaciones), [ids, publicaciones]);

  return (
    <FlatList
      contentContainerStyle={{
        width: '100%',
        maxWidth: MaxContentWidth,
        alignSelf: 'center',
        padding: Spacing.three,
        gap: Spacing.three,
      }}
      data={rutas}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => (
        <Card style={{ gap: Spacing.two }}>
          <RutaAdjunta ruta={item.ruta} publicacionId={item.id} />
          <Button
            compacto
            variante="texto"
            titulo="Ver publicación guardada"
            onPress={() =>
              router.push({ pathname: '/publicacion/[id]', params: { id: item.guardadoId } })
            }
          />
        </Card>
      )}
      ListEmptyComponent={
        ids == null ? (
          <EmptyState icono="ruta" titulo="Guardados no está disponible" />
        ) : (
          <EmptyState
            icono="ruta"
            titulo="Todavía no guardaste rutas"
            descripcion="Tocá el marcador de una publicación con ruta en el Muro para verla acá."
          />
        )
      }
    />
  );
}
