import { router } from 'expo-router';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { AppState, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ThemedText } from '@/components/themed-text';
import { Icon } from '@/components/ui/icon';
import { useTheme } from '@/hooks/use-theme';
import { avisarError } from '@/lib/avisos';
import { ErrorDatos } from '@/lib/datos/error';
import { cargarFaltantes } from '@/lib/datos/publicaciones';
import { supabase } from '@/lib/supabase';
import { useAppStore } from '@/store/app-store';

type Aviso = {
  id: string;
  destinatario: string;
  actor: string;
  tipo: 'like' | 'comentario' | 'repost' | 'cita';
  publicacion_id: string | null;
  creada: string;
  leida: boolean;
};
const Contexto = createContext<{
  lista: Aviso[] | null;
  error: boolean;
  actualizar: () => Promise<void>;
  abrir: (a: Aviso) => void;
} | null>(null);

export function useNotificaciones() {
  const valor = useContext(Contexto);
  if (!valor) throw new Error('Falta el proveedor de notificaciones.');
  return valor;
}

export function Notificaciones({ children }: { children: ReactNode }) {
  const yo = useAppStore((s) => s.yo?.id);
  const bloqueados = useAppStore((s) => s.bloqueados);
  const [avisos, setAvisos] = useState<Aviso[] | null>(null);
  const [error, setError] = useState(false);
  const [nuevo, setNuevo] = useState<string>();
  const version = useRef(0);
  const abriendo = useRef(false);
  const c = useTheme();
  const inset = useSafeAreaInsets();
  const actualizar = useCallback(async () => {
    if (!supabase || !yo) return;
    const turno = ++version.current;
    const { data, error } = await supabase
      .from('notificaciones_muro')
      .select('id,destinatario,actor,tipo,publicacion_id,creada,leida')
      .eq('destinatario', yo)
      .order('leida')
      .order('creada', { ascending: false })
      .limit(100)
      .returns<Aviso[]>();
    if (version.current !== turno || useAppStore.getState().yo?.id !== yo) return;
    setError(!!error);
    if (!error) setAvisos(data);
  }, [yo]);

  useEffect(() => {
    if (!supabase || !yo) return;
    const cliente = supabase;
    const canal = cliente
      .channel(`notificaciones-${yo}`)
      .on(
        'postgres_changes',
        {
          schema: 'public',
          table: 'notificaciones_muro',
          event: 'INSERT',
          filter: `destinatario=eq.${yo}`,
        },
        ({ new: fila }) => {
          if (fila.destinatario !== yo || useAppStore.getState().yo?.id !== yo) return;
          if (AppState.currentState === 'active') setNuevo(fila.id);
          void actualizar();
        },
      )
      .subscribe((estado) => {
        if (estado !== 'CLOSED') void actualizar();
      });
    const sub = AppState.addEventListener('change', (estado) => {
      if (estado === 'active') void actualizar();
      else setNuevo(undefined);
    });
    return () => {
      sub.remove();
      void cliente.removeChannel(canal);
    };
  }, [yo, actualizar]);

  useEffect(() => {
    if (!nuevo) return;
    const timer = setTimeout(() => setNuevo(undefined), 5000);
    return () => clearTimeout(timer);
  }, [nuevo]);

  async function abrir(a: Aviso) {
    if (!supabase || abriendo.current || a.destinatario !== yo) return;
    abriendo.current = true;
    setNuevo(undefined);
    try {
      const [post] = a.publicacion_id ? await cargarFaltantes([a.publicacion_id], []) : [];
      const compartida = a.tipo === 'repost' || a.tipo === 'cita';
      if (!post && compartida) {
        if (useAppStore.getState().yo?.id !== yo) return;
        // La bandeja puede seguir mostrando el id anterior mientras el muro lo tiene en caché.
        router.push({ pathname: '/publicacion/[id]', params: { id: 'no-disponible' } });
      } else {
        if (!post || post.autorId !== (compartida ? a.actor : yo))
          throw new ErrorDatos('La publicación ya no está disponible.');
        const originales = post.repostDe
          ? await cargarFaltantes([post.repostDe], useAppStore.getState().publicaciones)
          : [];
        const estado = useAppStore.getState();
        if (estado.yo?.id !== yo) return;
        const existe = estado.publicaciones.some((p) => p.id === post.id);
        estado.recibirPublicaciones([
          ...(existe
            ? estado.publicaciones.map((p) => (p.id === post.id ? post : p))
            : [...estado.publicaciones, post]),
          ...originales.filter((o) => !estado.publicaciones.some((p) => p.id === o.id)),
        ]);
        router.push({ pathname: '/publicacion/[id]', params: { id: post.id } });
      }
      if (!a.leida) {
        const { error } = await supabase.rpc('leer_notificaciones', { ids: [a.id] });
        if (error) throw new ErrorDatos('No pudimos marcar la notificación como leída.');
      }
    } catch (e) {
      if (useAppStore.getState().yo?.id === yo) avisarError(e);
    } finally {
      abriendo.current = false;
      void actualizar();
    }
  }
  const lista =
    avisos?.filter((a) => a.destinatario === yo && !bloqueados?.includes(a.actor)) ?? null;
  const aviso = lista?.find((a) => a.id === nuevo && !a.leida);
  return (
    <Contexto.Provider value={{ lista, error, actualizar, abrir }}>
      {children}
      {aviso && (
        <Pressable
          accessibilityRole="button"
          accessibilityLiveRegion="polite"
          onPress={() => abrir(aviso)}
          style={[
            styles.aviso,
            { top: inset.top + 8, backgroundColor: c.card, borderColor: c.border },
          ]}>
          <TextoAviso aviso={aviso} />
        </Pressable>
      )}
    </Contexto.Provider>
  );
}

const acciones = {
  like: 'le gustó tu publicación.',
  comentario: 'comentó tu publicación.',
  repost: 'reposteó tu publicación.',
  cita: 'citó tu publicación.',
};

export function TextoAviso({ aviso }: { aviso: Aviso }) {
  const nombre = useAppStore((s) => s.usuarios[aviso.actor]?.nombreCompleto) || 'Alguien';
  const like = aviso.tipo === 'like';
  return (
    <ThemedText style={{ flex: 1 }}>
      {like ? 'A ' : ''}
      <ThemedText type="defaultBold">{nombre}</ThemedText> {acciones[aviso.tipo]}
    </ThemedText>
  );
}

export function Campana() {
  const { lista } = useNotificaciones();
  const c = useTheme();
  const miId = useAppStore((s) => s.yo?.id);
  // Las solicitudes de amistad también esperan en la bandeja.
  const solicitudes = useAppStore((s) => s.solicitudes.some((x) => x.paraId === miId));
  const pendientes = solicitudes || lista?.some((a) => !a.leida);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={pendientes ? 'Notificaciones sin leer' : 'Notificaciones'}
      onPress={() => router.push('/notificaciones')}
      style={styles.boton}>
      <Icon nombre="notificaciones" size={24} color={c.text} />
      {pendientes && (
        <View style={[styles.punto, { backgroundColor: c.primary, borderColor: c.card }]} />
      )}
    </Pressable>
  );
}
const styles = StyleSheet.create({
  boton: { width: 48, height: 44, alignItems: 'center', justifyContent: 'center', marginRight: 6 },
  punto: {
    position: 'absolute',
    right: 9,
    top: 6,
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
  },
  aviso: {
    position: 'absolute',
    left: 16,
    right: 16,
    padding: 16,
    borderWidth: 1,
    borderRadius: 16,
    flexDirection: 'row',
  },
});
