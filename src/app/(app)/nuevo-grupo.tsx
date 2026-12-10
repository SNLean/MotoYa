import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { FormScreen } from '@/components/form-screen';
import { ThemedText } from '@/components/themed-text';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { TextField } from '@/components/ui/text-field';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { avisarError } from '@/lib/avisos';
import { validarRequerido } from '@/lib/validacion';
import { useAppStore, usePerfil } from '@/store/app-store';
import type { Id } from '@/types/models';

export default function NuevoGrupoScreen() {
  const router = useRouter();
  const amigos = useAppStore((s) => s.amigos);
  const crearGrupo = useAppStore((s) => s.crearGrupo);
  const [nombre, setNombre] = useState('');
  const [elegidos, setElegidos] = useState<Id[]>([]);
  const [error, setError] = useState<string>();

  const alternar = (id: Id) =>
    setElegidos((actual) =>
      actual.includes(id) ? actual.filter((x) => x !== id) : [...actual, id],
    );

  const [creando, setCreando] = useState(false);

  const crear = async () => {
    const mensaje = validarRequerido(nombre, 'Poné un nombre para el grupo.', 40);
    setError(mensaje ?? undefined);
    if (mensaje || !elegidos.length) return;
    setCreando(true);
    let id: Id;
    try {
      id = await crearGrupo(nombre, elegidos);
    } catch (e) {
      avisarError(e);
      return;
    } finally {
      setCreando(false);
    }
    router.dismiss();
    router.push({ pathname: '/chat/[id]', params: { id } });
  };

  return (
    <FormScreen
      pie={
        <Button
          titulo={
            elegidos.length
              ? `Crear grupo (${elegidos.length + 1} personas)`
              : 'Elegí al menos un amigo'
          }
          onPress={crear}
          cargando={creando}
          deshabilitado={!elegidos.length}
        />
      }>
      <TextField
        etiqueta="Nombre del grupo"
        placeholder="Ej.: Rodada del domingo"
        value={nombre}
        onChangeText={setNombre}
        error={error}
      />
      <ThemedText type="smallBold">¿A quién sumás?</ThemedText>
      {amigos.length ? (
        <Card>
          {amigos.map((id) => (
            <FilaAmigo
              key={id}
              id={id}
              elegido={elegidos.includes(id)}
              onPress={() => alternar(id)}
            />
          ))}
        </Card>
      ) : (
        <ThemedText themeColor="textSecondary">
          Para armar un grupo primero sumá amigos desde la pestaña Chats → Amigos.
        </ThemedText>
      )}
    </FormScreen>
  );
}

function FilaAmigo({ id, elegido, onPress }: { id: Id; elegido: boolean; onPress: () => void }) {
  const c = useTheme();
  const persona = usePerfil(id);
  if (!persona) return null;

  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: elegido }}
      onPress={onPress}
      style={({ pressed }) => [styles.fila, pressed && { opacity: 0.7 }]}>
      <Avatar persona={persona} size={40} />
      <ThemedText type="defaultBold" style={styles.flex}>
        {persona.nombreCompleto}
      </ThemedText>
      <View
        style={[
          styles.check,
          {
            borderColor: elegido ? c.primary : c.border,
            backgroundColor: elegido ? c.primary : 'transparent',
          },
        ]}>
        {elegido ? <Icon nombre="check" color={c.onPrimary} size={16} /> : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingVertical: Spacing.one,
  },
  check: {
    width: 26,
    height: 26,
    borderRadius: Radius.small,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
