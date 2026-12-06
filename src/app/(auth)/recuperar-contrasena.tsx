import { useRouter } from 'expo-router';
import { useState } from 'react';

import { FormScreen } from '@/components/form-screen';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { TextField } from '@/components/ui/text-field';
import { ErrorCuenta, pedirRecuperacion } from '@/lib/cuenta';
import { normalizarEmail, validarEmail } from '@/lib/validacion';

/**
 * "¿Olvidaste tu contraseña?": manda un mail con un enlace para elegir una
 * contraseña nueva. Por seguridad la respuesta es la misma exista o no una
 * cuenta con ese mail.
 */
export default function RecuperarContrasenaScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [enviando, setEnviando] = useState(false);
  const [errorEnvio, setErrorEnvio] = useState<string | null>(null);
  const [enviadoA, setEnviadoA] = useState<string | null>(null);

  const pedir = async () => {
    const nuevo = validarEmail(email) ?? undefined;
    setError(nuevo);
    setErrorEnvio(null);
    if (nuevo) return;
    setEnviando(true);
    const normalizado = normalizarEmail(email);
    try {
      await pedirRecuperacion(normalizado);
      setEnviadoA(normalizado);
    } catch (e) {
      setErrorEnvio(e instanceof ErrorCuenta ? e.message : 'Algo salió mal. Probá de nuevo.');
    } finally {
      setEnviando(false);
    }
  };

  if (enviadoA) {
    return (
      <FormScreen>
        <EmptyState
          icono="enviar"
          titulo="Revisá tu mail"
          descripcion={`Si hay una cuenta con ${enviadoA}, te mandamos un enlace para elegir una contraseña nueva. Tocalo desde este dispositivo.`}
        />
        <ThemedText type="small" themeColor="textSecondary">
          Si no lo ves en unos minutos, buscalo en Spam o Promociones, o pedilo de nuevo más tarde.
          Si te acordaste de la contraseña, podés ingresar como siempre.
        </ThemedText>
        <Button titulo="Ir a ingresar" onPress={() => router.replace('/ingresar')} />
        <Button titulo="Usar otro mail" variante="texto" onPress={() => setEnviadoA(null)} />
      </FormScreen>
    );
  }

  return (
    <FormScreen>
      <ThemedText type="subtitle">¿Olvidaste tu contraseña?</ThemedText>
      <ThemedText themeColor="textSecondary">
        Escribí el mail de tu cuenta y te mandamos un enlace para elegir una nueva.
      </ThemedText>
      <TextField
        etiqueta="Mail"
        placeholder="Ej.: lucia@gmail.com"
        value={email}
        onChangeText={(texto) => {
          setEmail(texto);
          setError(undefined);
        }}
        error={error}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        textContentType="emailAddress"
        onSubmitEditing={pedir}
        returnKeyType="send"
      />
      {errorEnvio ? (
        <ThemedText themeColor="danger" accessibilityLiveRegion="polite">
          {errorEnvio}
        </ThemedText>
      ) : null}
      <Button titulo="Mandarme el enlace" onPress={pedir} cargando={enviando} />
    </FormScreen>
  );
}
