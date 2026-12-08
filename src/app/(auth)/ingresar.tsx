import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet } from 'react-native';

import { BotonGoogle, SeparadorO } from '@/components/boton-google';
import { FormScreen } from '@/components/form-screen';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/text-field';
import { ErrorCuenta, ingresar } from '@/lib/cuenta';
import { supabaseConfigurado } from '@/lib/supabase';
import {
  hayErrores,
  normalizarEmail,
  quitarErroresEditados,
  validarIngreso,
  type Errores,
  type IngresoForm,
} from '@/lib/validacion';

export default function IngresarScreen() {
  const router = useRouter();
  const [datos, setDatos] = useState<IngresoForm>({ email: '', contrasena: '' });
  const [errores, setErrores] = useState<Errores<keyof IngresoForm>>({});
  const [enviando, setEnviando] = useState(false);
  const [errorEnvio, setErrorEnvio] = useState<string | null>(null);

  const cambiar = (nuevos: IngresoForm) => {
    setErrores(quitarErroresEditados(errores, datos, nuevos));
    setDatos(nuevos);
  };

  const entrar = async () => {
    const nuevos = validarIngreso(datos);
    setErrores(nuevos);
    setErrorEnvio(null);
    if (hayErrores(nuevos)) return;
    setEnviando(true);
    try {
      await ingresar(normalizarEmail(datos.email), datos.contrasena);
      // Con la sesión iniciada, la app cambia sola a la pantalla de inicio.
    } catch (e) {
      setErrorEnvio(e instanceof ErrorCuenta ? e.message : 'Algo salió mal. Probá de nuevo.');
      setEnviando(false);
    }
  };

  return (
    <FormScreen>
      <ThemedText type="subtitle">Ingresá a tu cuenta</ThemedText>
      <TextField
        etiqueta="Mail"
        placeholder="Ej.: lucia@gmail.com"
        value={datos.email}
        onChangeText={(email) => cambiar({ ...datos, email })}
        error={errores.email}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        textContentType="username"
      />
      <TextField
        etiqueta="Contraseña"
        value={datos.contrasena}
        onChangeText={(contrasena) => cambiar({ ...datos, contrasena })}
        error={errores.contrasena}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="current-password"
        textContentType="password"
        onSubmitEditing={entrar}
        returnKeyType="go"
      />
      {/* En modo de prueba no hay contraseñas que recuperar. */}
      {supabaseConfigurado ? (
        <Button
          titulo="¿Olvidaste tu contraseña?"
          variante="texto"
          compacto
          style={styles.olvide}
          onPress={() => router.push('/recuperar-contrasena')}
        />
      ) : null}
      {errorEnvio ? (
        <ThemedText themeColor="danger" accessibilityLiveRegion="polite">
          {errorEnvio}
        </ThemedText>
      ) : null}
      <Button titulo="Ingresar" onPress={entrar} cargando={enviando} />

      <SeparadorO />
      <BotonGoogle />

      <Button
        titulo="¿No tenés cuenta? Creala acá"
        variante="texto"
        onPress={() => router.replace('/registro')}
      />
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  olvide: {
    alignSelf: 'flex-end',
  },
});
