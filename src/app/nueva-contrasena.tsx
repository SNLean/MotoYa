import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FormScreen } from '@/components/form-screen';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/text-field';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { cerrarSesion, ErrorCuenta } from '@/lib/cuenta';
import { elegirContrasenaNueva } from '@/lib/sesion';
import {
  hayErrores,
  LARGO_MINIMO_CONTRASENA,
  quitarErroresEditados,
  validarContrasenaNueva,
  type ContrasenaNuevaForm,
  type Errores,
} from '@/lib/validacion';

/**
 * Se muestra al volver desde el enlace de "¿Olvidaste tu contraseña?": hasta
 * elegir la contraseña nueva no se entra a la app.
 */
export default function NuevaContrasenaScreen() {
  const c = useTheme();
  const [datos, setDatos] = useState<ContrasenaNuevaForm>({ contrasena: '', repetir: '' });
  const [errores, setErrores] = useState<Errores<keyof ContrasenaNuevaForm>>({});
  const [enviando, setEnviando] = useState(false);
  const [errorEnvio, setErrorEnvio] = useState<string | null>(null);

  const cambiar = (nuevos: ContrasenaNuevaForm) => {
    setErrores(quitarErroresEditados(errores, datos, nuevos));
    setDatos(nuevos);
  };

  const guardar = async () => {
    const nuevos = validarContrasenaNueva(datos);
    setErrores(nuevos);
    setErrorEnvio(null);
    if (hayErrores(nuevos)) return;
    setEnviando(true);
    try {
      await elegirContrasenaNueva(datos.contrasena);
      // Con la contraseña guardada, la app cambia sola a la pantalla de inicio.
    } catch (e) {
      setErrorEnvio(e instanceof ErrorCuenta ? e.message : 'Algo salió mal. Probá de nuevo.');
      setEnviando(false);
    }
  };

  const pie = (
    <View style={styles.pie}>
      {errorEnvio ? (
        <ThemedText themeColor="danger" accessibilityLiveRegion="polite">
          {errorEnvio}
        </ThemedText>
      ) : null}
      <Button titulo="Guardar y entrar" onPress={guardar} cargando={enviando} />
      <Button titulo="Cancelar" variante="texto" onPress={() => void cerrarSesion()} />
    </View>
  );

  return (
    <SafeAreaView style={[styles.flex, { backgroundColor: c.background }]} edges={['top']}>
      <FormScreen pie={pie}>
        <ThemedText type="title" accessibilityRole="header">
          Elegí una contraseña nueva
        </ThemedText>
        <ThemedText themeColor="textSecondary">
          La vas a usar desde ahora para ingresar con tu mail. Si cancelás, seguís con la que
          tenías.
        </ThemedText>
        <TextField
          etiqueta="Contraseña nueva"
          value={datos.contrasena}
          onChangeText={(contrasena) => cambiar({ ...datos, contrasena })}
          error={errores.contrasena}
          ayuda={`Al menos ${LARGO_MINIMO_CONTRASENA} caracteres, con letras y números.`}
          secureTextEntry
          autoCapitalize="none"
          autoComplete="new-password"
          textContentType="newPassword"
        />
        <TextField
          etiqueta="Repetí la contraseña"
          value={datos.repetir}
          onChangeText={(repetir) => cambiar({ ...datos, repetir })}
          error={errores.repetir}
          secureTextEntry
          autoCapitalize="none"
          autoComplete="new-password"
          textContentType="newPassword"
          onSubmitEditing={guardar}
          returnKeyType="done"
        />
      </FormScreen>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  pie: {
    gap: Spacing.two,
  },
});
