import { useLocalSearchParams, useNavigation, useRouter } from 'expo-router';
import { Composer } from '@/components/composer';
import { FormScreen } from '@/components/form-screen';
import { EmptyState } from '@/components/ui/empty-state';
import { useAppStore } from '@/store/app-store';

export default function CitarScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const yo = useAppStore((s) => s.yo);
  const original = useAppStore((s) => s.publicaciones.find((p) => p.id === id));
  const router = useRouter();
  const navigation = useNavigation();
  if (!yo || !original)
    return <EmptyState icono="compartir" titulo="La publicación ya no está disponible" />;
  return (
    <FormScreen>
      <Composer
        yo={yo}
        original={original}
        alPublicar={() => {
          if (navigation.isFocused()) router.back();
        }}
      />
    </FormScreen>
  );
}
