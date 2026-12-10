import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ArticuloCard } from '@/components/articulo-card';
import { FormScreen } from '@/components/form-screen';
import { PostCard } from '@/components/post-card';
import { ProfileHeader } from '@/components/profile-header';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { cerrarSesion } from '@/lib/cuenta';
import { formatearDni, formatearPatente, formatearTelefono } from '@/lib/formato';
import { supabaseConfigurado } from '@/lib/supabase';
import { perfilPublicoDe, useAppStore } from '@/store/app-store';

export default function PerfilScreen() {
  const c = useTheme();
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
        publicaciones={mias.length}>
        <Button
          titulo={yo.moto ? 'Editar mi moto' : 'Sumar mi moto'}
          icono={yo.moto ? 'editar' : 'agregar'}
          variante="secundario"
          compacto
          onPress={() => router.push('/editar-moto')}
        />
      </ProfileHeader>

      <Card>
        <View style={styles.privado}>
          <Icon nombre="candado" color={c.textSecondary} size={16} />
          <ThemedText type="smallBold" themeColor="textSecondary">
            Datos privados: solo los ves vos
          </ThemedText>
        </View>
        <Dato etiqueta="DNI" valor={formatearDni(yo.dni)} />
        <Dato etiqueta="Teléfono" valor={formatearTelefono(yo.telefono)} />
        <Dato etiqueta="Mail" valor={yo.email} />
        {yo.moto ? <Dato etiqueta="Patente" valor={formatearPatente(yo.moto.patente)} /> : null}
      </Card>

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

      <Button
        titulo="Cerrar sesión"
        icono="salir"
        variante="peligro"
        onPress={() => void cerrarSesion()}
        style={styles.salir}
      />
      <ThemedText type="caption" themeColor="textSecondary" style={styles.centrado}>
        {supabaseConfigurado
          ? 'Tu cuenta y tu perfil quedan guardados. Las publicaciones, el market, los viajes y los chats todavía son datos de prueba de este teléfono.'
          : 'Modo de prueba: tus datos se guardan solo en este dispositivo. Al cerrar sesión se borran.'}
      </ThemedText>
    </FormScreen>
  );
}

function filasDeDos<T>(items: T[]): T[][] {
  const filas: T[][] = [];
  for (let i = 0; i < items.length; i += 2) filas.push(items.slice(i, i + 2));
  return filas;
}

function Dato({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  return (
    <View style={styles.dato}>
      <ThemedText type="small" themeColor="textSecondary">
        {etiqueta}
      </ThemedText>
      <ThemedText type="smallBold">{valor}</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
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
  privado: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  dato: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  salir: {
    marginTop: Spacing.four,
  },
  centrado: {
    textAlign: 'center',
  },
});
