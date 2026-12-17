import { useRouter } from 'expo-router';
import { View } from 'react-native';

import { CiudadDePerfil } from '@/components/ciudad-de-perfil';
import { EditarFotoPerfil } from '@/components/editar-foto-perfil';
import { FormScreen } from '@/components/form-screen';
import { ProfileHeader } from '@/components/profile-header';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Spacing } from '@/constants/theme';
import { formatearDni, formatearPatente, formatearTelefono } from '@/lib/formato';
import { perfilPublicoDe, useAppStore } from '@/store/app-store';

export default function InformacionPersonalScreen() {
  const router = useRouter();
  const yo = useAppStore((s) => s.yo);
  const permiteCiudad = useAppStore((s) => s.promociones !== undefined);
  if (!yo) return null;

  return (
    <FormScreen>
      <ThemedText type="subtitle">Datos privados</ThemedText>
      <Card style={{ gap: Spacing.three }}>
        <ThemedText type="small" themeColor="textSecondary">
          Solo vos podés ver estos datos.
        </ThemedText>
        <Dato etiqueta="DNI" valor={formatearDni(yo.dni)} />
        <Dato etiqueta="Teléfono" valor={formatearTelefono(yo.telefono)} />
        <Dato etiqueta="Correo electrónico" valor={yo.email} />
        {yo.moto && <Dato etiqueta="Patente" valor={formatearPatente(yo.moto.patente)} />}
      </Card>
      <ThemedText type="subtitle">Perfil público</ThemedText>
      <ProfileHeader perfil={perfilPublicoDe(yo)}>
        <EditarFotoPerfil key={yo.id} id={yo.id} />
        <Button
          titulo={yo.moto ? 'Editar mi moto' : 'Sumar mi moto'}
          icono={yo.moto ? 'editar' : 'agregar'}
          variante="secundario"
          compacto
          onPress={() => router.push('/editar-moto')}
        />
      </ProfileHeader>
      {permiteCiudad && <CiudadDePerfil key={yo.id} yo={yo} />}
    </FormScreen>
  );
}

function Dato({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  return (
    <View>
      <ThemedText type="small" themeColor="textSecondary">{etiqueta}</ThemedText>
      <ThemedText type="defaultBold">{valor}</ThemedText>
    </View>
  );
}
