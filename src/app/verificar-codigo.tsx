import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FormScreen } from '@/components/form-screen';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/text-field';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import {
  ErrorDelCodigo,
  LARGO_DEL_CODIGO,
  mandarCodigo,
  mensajeDelCodigo,
  normalizarCodigo,
  verificarCodigo,
} from '@/lib/codigo-de-ingreso';
import { cerrarSesion } from '@/lib/cuenta';
import { seguirDespuesDelCodigo, useSesion } from '@/lib/sesion';

const mensajeDe = (e: unknown) =>
  e instanceof ErrorDelCodigo ? e.message : 'Algo salió mal. Probá de nuevo.';

/**
 * Cada sesión nueva confirma el ingreso con el código de 6 cifras que llega por
 * mail (decisión docs/decisiones/0029). Al abrir la pantalla se manda uno.
 */
export default function VerificarCodigoScreen() {
  const c = useTheme();
  const estado = useSesion((s) => s.estado);
  const email = estado.tipo === 'verificar-codigo' ? estado.email : '';
  const [codigo, setCodigo] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [mandando, setMandando] = useState(false);
  const [revisando, setRevisando] = useState(false);
  const yaMandado = useRef(false);

  const mandar = async () => {
    setMandando(true);
    setError(null);
    setAviso(null);
    try {
      await mandarCodigo();
      setAviso(`Te mandamos un código a ${email}. Vence en 10 minutos.`);
    } catch (e) {
      setError(mensajeDe(e));
    } finally {
      setMandando(false);
    }
  };

  // Uno solo al abrir, aunque el efecto corra dos veces en desarrollo.
  useEffect(() => {
    if (yaMandado.current) return;
    yaMandado.current = true;
    void mandar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const revisar = async () => {
    if (codigo.length !== LARGO_DEL_CODIGO) {
      setError(`El código tiene ${LARGO_DEL_CODIGO} cifras.`);
      return;
    }
    setRevisando(true);
    setError(null);
    try {
      const resultado = await verificarCodigo(codigo);
      if (resultado === 'ok') {
        // Con el código puesto, la app cambia sola a la pantalla que sigue.
        await seguirDespuesDelCodigo();
        return;
      }
      setError(mensajeDelCodigo(resultado));
      setCodigo('');
    } catch (e) {
      setError(mensajeDe(e));
    }
    setRevisando(false);
  };

  const pie = (
    <View style={styles.pie}>
      {error ? (
        <ThemedText themeColor="danger" accessibilityLiveRegion="polite">
          {error}
        </ThemedText>
      ) : null}
      <Button titulo="Entrar" onPress={revisar} cargando={revisando} />
      <Button
        titulo="Mandar otro código"
        variante="secundario"
        onPress={() => void mandar()}
        cargando={mandando}
      />
      <Button titulo="Salir" variante="texto" onPress={() => void cerrarSesion()} />
    </View>
  );

  return (
    <SafeAreaView style={[styles.flex, { backgroundColor: c.background }]} edges={['top']}>
      <FormScreen pie={pie}>
        <ThemedText type="title" accessibilityRole="header">
          Poné el código del mail
        </ThemedText>
        <ThemedText themeColor="textSecondary" accessibilityLiveRegion="polite">
          {aviso ?? 'Para cuidar tu cuenta, cada vez que entrás te mandamos un código por mail.'}
        </ThemedText>
        <TextField
          etiqueta="Código"
          value={codigo}
          onChangeText={(texto) => {
            setCodigo(normalizarCodigo(texto));
            setError(null);
          }}
          ayuda="Si no llega, mirá en correo no deseado."
          keyboardType="number-pad"
          maxLength={LARGO_DEL_CODIGO}
          autoComplete="one-time-code"
          textContentType="oneTimeCode"
          onSubmitEditing={revisar}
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
