import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { FormScreen } from '@/components/form-screen';
import { PostCard } from '@/components/post-card';
import { ProfileHeader } from '@/components/profile-header';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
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
  if (!yo) return null;

  const mias = publicaciones.filter((p) => p.autorId === yo.id);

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
      {mias.length ? (
        mias.map((p) => <PostCard key={p.id} publicacion={p} />)
      ) : (
        <ThemedText themeColor="textSecondary">
          Todavía no publicaste nada. ¡Contale algo a la comunidad desde Inicio!
        </ThemedText>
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
