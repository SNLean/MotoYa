import { Image } from 'expo-image';
import { useState, type ReactNode } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Icon, type NombreIcono } from '@/components/ui/icon';
import { Fuentes, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { agregarFotos, lugaresLibres, MAX_FOTOS, moverFoto, quitarFoto } from '@/lib/fotos';
import { elegirDeLaGaleria, ErrorFotos, sacarFoto, uriDeFoto } from '@/lib/fotos-del-telefono';

const LADO = 96;

type Props = {
  fotos: string[];
  onCambiar: (fotos: string[]) => void;
  onOcupado?: (ocupado: boolean) => void;
  accionPublicar?: ReactNode;
  elegirRuta?: () => void;
  /** Error de validación del formulario (p. ej. «Sumá al menos una foto.»). */
  error?: string;
};

/**
 * Fotos de un artículo: se suman de la galería o con la cámara, se ordenan con las
 * flechas y la primera es la portada del Market.
 */
export function SelectorDeFotos({
  fotos,
  onCambiar,
  error,
  onOcupado,
  accionPublicar,
  elegirRuta,
}: Props) {
  const c = useTheme();
  const [cargando, setCargando] = useState<'galeria' | 'camara' | null>(null);
  const [problema, setProblema] = useState<ErrorFotos | null>(null);
  const libres = lugaresLibres(fotos);
  const mensaje = problema?.message ?? error;
  const enMuro = !!accionPublicar;
  const mostrarOrden = !enMuro || fotos.length > 1;

  const sumar = async (origen: 'galeria' | 'camara') => {
    setProblema(null);
    setCargando(origen);
    onOcupado?.(true);
    try {
      const nuevas =
        origen === 'galeria'
          ? await elegirDeLaGaleria(libres)
          : [await sacarFoto()].filter((f): f is string => f !== null);
      if (nuevas.length > 0) onCambiar(agregarFotos(fotos, nuevas));
    } catch (e) {
      setProblema(e instanceof ErrorFotos ? e : new ErrorFotos('No pudimos sumar la foto.'));
    } finally {
      setCargando(null);
      onOcupado?.(false);
    }
  };

  return (
    <View style={styles.grupo}>
      {(!enMuro || fotos.length > 0) && (
        <View style={styles.encabezado}>
          <ThemedText type="smallBold">Fotos</ThemedText>
          <ThemedText type="caption" themeColor="textSecondary">
            {fotos.length} de {MAX_FOTOS}
          </ThemedText>
        </View>
      )}
      {!enMuro && (
        <ThemedText type="caption" themeColor="textSecondary">
          La primera es la portada. Usá las flechas para cambiar el orden.
        </ThemedText>
      )}

      {fotos.length > 0 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.fila}>
          {fotos.map((foto, i) => (
            <View key={foto} style={styles.miniatura}>
              <View
                style={[
                  styles.marco,
                  { borderColor: i === 0 ? c.accent : c.border, backgroundColor: c.primarySoft },
                ]}>
                <Image
                  source={{ uri: uriDeFoto(foto) }}
                  style={styles.imagen}
                  contentFit="cover"
                  accessibilityLabel={i === 0 && mostrarOrden ? 'Foto 1, portada' : `Foto ${i + 1}`}
                />
                {i === 0 && mostrarOrden && (
                  <View style={[styles.portada, { backgroundColor: c.accent }]}>
                    <ThemedText style={[styles.textoPortada, { color: c.onAccent }]}>
                      Portada
                    </ThemedText>
                  </View>
                )}
              </View>
              <View style={styles.controles}>
                {mostrarOrden && (
                  <Control
                    icono="atras"
                    etiqueta={`Mover la foto ${i + 1} a la izquierda`}
                    deshabilitado={i === 0}
                    onPress={() => onCambiar(moverFoto(fotos, i, i - 1))}
                  />
                )}
                <Control
                  icono="cerrar"
                  etiqueta={`Sacar la foto ${i + 1}`}
                  onPress={() => onCambiar(quitarFoto(fotos, i))}
                />
                {mostrarOrden && (
                  <Control
                    icono="siguiente"
                    etiqueta={`Mover la foto ${i + 1} a la derecha`}
                    deshabilitado={i === fotos.length - 1}
                    onPress={() => onCambiar(moverFoto(fotos, i, i + 1))}
                  />
                )}
              </View>
            </View>
          ))}
        </ScrollView>
      )}

      <View style={[styles.botones, enMuro && styles.barra]}>
        <Button
          titulo={enMuro ? 'Fotos' : 'Galería'}
          enBarra={!!elegirRuta}
          icono="galeria"
          variante={enMuro ? 'texto' : 'secundario'}
          compacto
          cargando={cargando === 'galeria'}
          deshabilitado={libres === 0 || cargando !== null}
          onPress={() => sumar('galeria')}
          style={!enMuro && styles.flex}
        />
        <Button
          titulo="Cámara"
          enBarra={!!elegirRuta}
          icono="camara"
          variante={enMuro ? 'texto' : 'secundario'}
          compacto
          cargando={cargando === 'camara'}
          deshabilitado={libres === 0 || cargando !== null}
          onPress={() => sumar('camara')}
          style={!enMuro && styles.flex}
        />
        {elegirRuta && fotos.length === 0 && (
          <Button
            titulo="Ruta"
            icono="ruta"
            variante="texto"
            compacto
            enBarra
            deshabilitado={cargando !== null}
            onPress={elegirRuta}
          />
        )}
        {accionPublicar}
      </View>

      {libres === 0 && (
        <ThemedText type="caption" themeColor="textSecondary">
          Llegaste al máximo de {MAX_FOTOS} fotos.
        </ThemedText>
      )}
      {mensaje && (
        <ThemedText type="caption" themeColor="danger" accessibilityLiveRegion="polite">
          {mensaje}
        </ThemedText>
      )}
      {problema?.motivo === 'sin-permiso' && (
        <Button
          titulo="Abrir ajustes"
          variante="texto"
          compacto
          onPress={() => Linking.openSettings()}
        />
      )}
    </View>
  );
}

function Control({
  icono,
  etiqueta,
  deshabilitado = false,
  onPress,
}: {
  icono: NombreIcono;
  etiqueta: string;
  deshabilitado?: boolean;
  onPress: () => void;
}) {
  const c = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={etiqueta}
      accessibilityState={{ disabled: deshabilitado }}
      disabled={deshabilitado}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => [
        styles.control,
        { borderColor: c.border, backgroundColor: c.card },
        deshabilitado && styles.apagado,
        pressed && { opacity: 0.6 },
      ]}>
      <Icon nombre={icono} color={c.text} size={16} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  grupo: {
    gap: Spacing.two,
  },
  encabezado: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  fila: {
    gap: Spacing.three,
    paddingVertical: Spacing.one,
  },
  miniatura: {
    width: LADO,
    gap: Spacing.two,
  },
  marco: {
    width: LADO,
    height: LADO,
    borderRadius: Radius.medium,
    borderWidth: 2,
    overflow: 'hidden',
  },
  imagen: {
    flex: 1,
  },
  portada: {
    position: 'absolute',
    left: Spacing.one,
    bottom: Spacing.one,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.half,
    borderRadius: Radius.pill,
  },
  textoPortada: {
    fontFamily: Fuentes.semibold,
    fontSize: 12,
    lineHeight: 16,
  },
  controles: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  control: {
    width: 30,
    height: 30,
    borderRadius: Radius.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  apagado: {
    opacity: 0.35,
  },
  botones: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  barra: { alignItems: 'center', flexWrap: 'wrap', gap: Spacing.half },
});
