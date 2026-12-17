import { useRouter } from 'expo-router';
import { useState } from 'react';

import { FormScreen } from '@/components/form-screen';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/text-field';
import { ErrorCuenta, pedirRecuperacion, verificarRecuperacion } from '@/lib/cuenta';
import { normalizarEmail, validarEmail } from '@/lib/validacion';

export default function RecuperarContrasenaScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [enviando, setEnviando] = useState(false);
  const [errorEnvio, setErrorEnvio] = useState<string | null>(null);
  const [conCodigo, setConCodigo] = useState(false);
  const [codigo, setCodigo] = useState('');

  const cambiarPaso = (verificar: boolean) => {
    setConCodigo(verificar);
    setCodigo('');
    setError(undefined);
    setErrorEnvio(null);
  };

  const continuar = async () => {
    if (enviando) return;
    const nuevo = validarEmail(email) ?? undefined;
    setError(nuevo);
    setErrorEnvio(null);
    if (nuevo) return;
    if (conCodigo && !/^\d{6,10}$/.test(codigo)) {
      setErrorEnvio('Ingresá el código completo del mail.');
      return;
    }
    setEnviando(true);
    const normalizado = normalizarEmail(email);
    try {
      if (conCodigo) {
        await verificarRecuperacion(normalizado, codigo);
      } else {
        await pedirRecuperacion(normalizado);
        cambiarPaso(true);
      }
    } catch (e) {
      setErrorEnvio(e instanceof ErrorCuenta ? e.message : 'Algo salió mal. Probá de nuevo.');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <FormScreen>
      <ThemedText type="subtitle">
        {conCodigo ? 'Ingresá el código' : '¿Olvidaste tu contraseña?'}
      </ThemedText>
      <ThemedText themeColor="textSecondary">
        {conCodigo
          ? 'Usá el último código para cambiar tu contraseña, aunque lo hayas pedido desde otro dispositivo.'
          : 'Si hay una cuenta con ese mail, te mandamos un código. Podés usarlo en cualquier celular o PC.'}
      </ThemedText>
      <TextField
        etiqueta="Mail"
        placeholder="Ej.: lucia@gmail.com"
        value={email}
        onChangeText={(texto) => {
          setEmail(texto);
          setError(undefined);
          setErrorEnvio(null);
        }}
        error={error}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        textContentType="emailAddress"
        onSubmitEditing={conCodigo ? undefined : continuar}
        returnKeyType={conCodigo ? 'next' : 'send'}
      />
      {conCodigo && (
        <TextField
          etiqueta="Código del mail"
          value={codigo}
          onChangeText={(texto) => {
            setCodigo(texto.replace(/[\s-]/g, ''));
            setErrorEnvio(null);
          }}
          ayuda="Si no lo ves, revisá Spam o Promociones."
          keyboardType="number-pad"
          autoComplete="one-time-code"
          textContentType="oneTimeCode"
          onSubmitEditing={continuar}
          returnKeyType="done"
        />
      )}
      {errorEnvio ? (
        <ThemedText themeColor="danger" accessibilityLiveRegion="polite">
          {errorEnvio}
        </ThemedText>
      ) : null}
      <Button
        titulo={conCodigo ? 'Verificar código' : 'Mandarme un código'}
        onPress={continuar}
        cargando={enviando}
      />
      <Button
        titulo={conCodigo ? 'Pedir otro código' : 'Ya tengo un código'}
        variante="secundario"
        onPress={() => cambiarPaso(!conCodigo)}
        deshabilitado={enviando}
      />
      <Button
        titulo="Ir a ingresar"
        variante="texto"
        onPress={() => router.replace('/ingresar')}
        deshabilitado={enviando}
      />
    </FormScreen>
  );
}
