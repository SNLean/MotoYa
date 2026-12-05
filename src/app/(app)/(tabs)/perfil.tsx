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
import { formatearDni, formatearPatente } from '@/lib/formato';
import { perfilPublicoDe, useAppStore } from '@/store/app-store';

export default function PerfilScreen() {
  const c = useTheme();
  const router = useRouter();
  const yo = useAppStore((s) => s.yo);
  const amigos = useAppStore((s) => s.amigos);
  const publicaciones = useAppStore((s) => s.publicaciones);
  const cerrarSesion = useAppStore((s) => s.cerrarSesion);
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
        onPress={cerrarSesion}
        style={styles.salir}
      />
      <ThemedText type="caption" themeColor="textSecondary" style={styles.centrado}>
        Por ahora tus datos se guardan solo en este dispositivo. Al cerrar sesión se borran.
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
