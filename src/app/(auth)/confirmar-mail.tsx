import { useLocalSearchParams, useRouter } from 'expo-router';

import { FormScreen } from '@/components/form-screen';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';

/** Después de crear la cuenta, si Supabase pide confirmar el mail. */
export default function ConfirmarMailScreen() {
  const router = useRouter();
  const { email } = useLocalSearchParams<{ email?: string }>();

  return (
    <FormScreen>
      <EmptyState
        icono="enviar"
        titulo="Revisá tu mail"
        descripcion={`Te mandamos un enlace${email ? ` a ${email}` : ''} para confirmar tu cuenta. Tocalo desde este teléfono y vas a entrar directo a MotoYa.`}
      />
      <ThemedText type="small" themeColor="textSecondary">
        Si no lo ves, buscalo en Spam o Promociones. Si lo abrís en otro dispositivo, después volvé
        acá e ingresá con tu mail y tu contraseña.
      </ThemedText>
      <Button titulo="Ir a ingresar" onPress={() => router.replace('/ingresar')} />
    </FormScreen>
  );
}
