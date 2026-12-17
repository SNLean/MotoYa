import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ArticuloCard } from '@/components/articulo-card';
import { FormScreen } from '@/components/form-screen';
import { PostCard } from '@/components/post-card';
import { ProfileHeader } from '@/components/profile-header';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Icon, type NombreIcono } from '@/components/ui/icon';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { perfilPublicoDe, useAppStore } from '@/store/app-store';

export default function PerfilScreen() {
  const router = useRouter();
  const yo = useAppStore((s) => s.yo);
  const amigos = useAppStore((s) => s.amigos);
  const publicaciones = useAppStore((s) => s.publicaciones);
  const articulos = useAppStore((s) => s.articulos);
  const [seccion, setSeccion] = useState<'muro' | 'market'>('muro');
  if (!yo) return null;

  const mias = publicaciones.filter((p) => p.autorId === yo.id);
  const misArticulos = articulos.filter((a) => a.vendedorId === yo.id);

  return (
    <FormScreen>
      <ProfileHeader
        perfil={perfilPublicoDe(yo)}
        amigos={amigos.length}
        publicaciones={mias.length}
        alTocarAmigos={() => router.push({ pathname: '/chats', params: { seccion: 'amigos' } })}>
        <Button
          titulo="Editar perfil"
          variante="secundario"
          compacto
          onPress={() => router.push('/informacion-personal')}
          style={styles.flex}
        />
        <Button
          titulo={yo.moto ? 'Mi moto' : 'Sumar mi moto'}
          variante="secundario"
          compacto
          onPress={() => router.push('/editar-moto')}
          style={styles.flex}
        />
      </ProfileHeader>
      <View>
        {process.env.EXPO_PUBLIC_BETA !== 'true' && (
          <Atajo icono="moto" titulo="Viajes y envíos" onPress={() => router.push('/viajes')} />
        )}
        <Atajo icono="guardar" titulo="Guardados" onPress={() => router.push('/guardados')} />
        <Atajo icono="ruta" titulo="Tus rutas" onPress={() => router.push('/tus-rutas')} ultimo />
      </View>
      <ThemedText type="subtitle">Mis publicaciones</ThemedText>
      <SegmentedControl
        opciones={[
          { valor: 'muro', etiqueta: 'Muro', contador: mias.length },
          { valor: 'market', etiqueta: 'Market', contador: misArticulos.length },
        ]}
        valor={seccion}
        onCambiar={setSeccion}
      />
      {seccion === 'muro' ? (
        mias.length ? (
          mias.map((p) => <PostCard key={p.id} publicacion={p} />)
        ) : (
          <ThemedText themeColor="textSecondary">
            Todavía no publicaste nada. ¡Contale algo a la comunidad desde Inicio!
          </ThemedText>
        )
      ) : misArticulos.length ? (
        <View style={styles.grilla}>
          {filasDeDos(misArticulos).map((fila) => (
            <View key={fila[0].id} style={styles.fila}>
              {fila.map((a) => (
                <ArticuloCard key={a.id} articulo={a} />
              ))}
              {/* Con cantidad impar, un hueco evita que la última ocupe todo el ancho. */}
              {fila.length === 1 ? <View style={styles.flex} /> : null}
            </View>
          ))}
        </View>
      ) : (
        <View style={styles.vacio}>
          <ThemedText themeColor="textSecondary">Todavía no vendés nada en el Market.</ThemedText>
          <Button
            titulo="Vender algo"
            icono="agregar"
            variante="secundario"
            compacto
            onPress={() => router.push('/vender')}
          />
        </View>
      )}
    </FormScreen>
  );
}

/** Una fila que lleva a otra parte de la app: toda la fila se toca. */
function Atajo({
  icono,
  titulo,
  onPress,
  ultimo = false,
}: {
  icono: NombreIcono;
  titulo: string;
  onPress: () => void;
  ultimo?: boolean;
}) {
  const c = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={[
        styles.atajo,
        !ultimo && { borderBottomColor: c.border, borderBottomWidth: StyleSheet.hairlineWidth },
      ]}>
      <Icon nombre={icono} color={c.text} size={22} />
      <ThemedText type="defaultBold" style={styles.flex}>
        {titulo}
      </ThemedText>
      <Icon nombre="siguiente" color={c.textSecondary} size={18} />
    </Pressable>
  );
}

function filasDeDos<T>(items: T[]): T[][] {
  const filas: T[][] = [];
  for (let i = 0; i < items.length; i += 2) filas.push(items.slice(i, i + 2));
  return filas;
}

const styles = StyleSheet.create({
  atajo: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  flex: {
    flex: 1,
  },
  grilla: {
    gap: Spacing.three,
  },
  fila: {
    flexDirection: 'row',
    gap: Spacing.three,
  },
  vacio: {
    gap: Spacing.two,
    alignItems: 'flex-start',
  },
});
