import { useEffect, useMemo, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Composer } from '@/components/composer';
import { RutaAdjunta } from '@/components/ruta-adjunta';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { nombreDeCoordenada, tramosDeLaRuta, type Coordenada, type Parada } from '@/lib/paradas';
import { pedirRuta, ErrorDeRuta } from '@/lib/ruta';
import {
  ajustarTrazado,
  armarRutaCompartida,
  type BorradorRuta,
  type RutaCompartida,
} from '@/lib/ruta-compartida';
import CapturaRuta from './captura-ruta';
import { useAppStore } from '@/store/app-store';
import { BuscadorDeDirecciones } from './buscador-de-direcciones';
import { Mapa } from './mapa';

type Props = {
  ubicacion: Coordenada | null;
  cerrar: () => void;
} & (
  | { inicial: RutaCompartida | 'grabar'; grabar: () => void }
  | {
      inicial: 'planificar';
      rutaInicial?: BorradorRuta;
      adjuntar: (ruta: BorradorRuta) => void;
    }
);

export function CrearRecorrido(props: Props) {
  const { ubicacion, inicial, cerrar } = props;
  const yo = useAppStore((s) => s.yo);
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const ruta = typeof inicial === 'object' ? inicial : null;
  const previaInicial = props.inicial === 'planificar' ? props.rutaInicial : undefined;
  const [paradas, setParadas] = useState<(Parada | null)[]>(
    previaInicial?.ruta.paradas ?? [null, null],
  );
  const [editando, editar] = useState<number | null>(
    inicial === 'planificar' && !previaInicial ? 1 : null,
  );
  const [enMapa, mostrarMapa] = useState(false);
  const [punto, marcar] = useState<Parada | null>(null);
  const [sinEditor, setSinEditor] = useState(false);
  const [tocandoMapa, setTocandoMapa] = useState(false);
  const [anterior, guardarAnterior] = useState<BorradorRuta>();
  const [ajustando, ajustar] = useState(false);
  const [falloAjuste, avisar] = useState('');
  const [resultado, setResultado] = useState<{
    paradas: (Parada | null)[];
    borrador?: BorradorRuta;
    error?: string;
  }>();
  const vigente = resultado?.paradas === paradas ? resultado : undefined;
  const borrador =
    vigente?.borrador ?? (paradas === previaInicial?.ruta.paradas ? previaInicial : undefined);
  const previa = borrador?.ruta;
  const error = vigente?.error;
  const calculando = !previa && !error && !paradas.includes(null);

  // Cambiar el scroll del formulario al tocar el mapa no debe reiniciar el gesto.
  const editor = useMemo(() => {
    if (!borrador || sinEditor) return;
    return (
      <CapturaRuta
        puntos={borrador.ruta.puntos}
        guias={borrador.guias}
        alFallar={async () => {
          setSinEditor(true);
          setTocandoMapa(false);
        }}
        alMover={async (desde, hasta, indice) => {
          setTocandoMapa(false);
          ajustar(true);
          avisar('');
          try {
            const nuevo = await ajustarTrazado(borrador, desde, hasta, indice, pedirRuta);
            guardarAnterior(borrador);
            setResultado({ paradas, borrador: nuevo });
          } catch (e) {
            avisar(e instanceof Error ? e.message : 'No se pudo ajustar el recorrido.');
          } finally {
            ajustar(false);
          }
        }}
        dom={{ style: StyleSheet.absoluteFill, scrollEnabled: false }}
      />
    );
  }, [borrador, paradas, sinEditor]);

  useEffect(() => {
    if (!calculando) return;
    const lugares = paradas.filter((p) => p !== null);
    const tramos = tramosDeLaRuta(null, lugares);
    if (!tramos) return;
    let activo = true;
    pedirRuta(tramos)
      .then((r) => {
        if (!activo) return;
        setResultado({
          paradas,
          borrador: {
            guias: [],
            ruta: armarRutaCompartida(
              'planificada',
              r.puntos,
              lugares,
              r.distanciaMetros,
              r.duracionSegundos,
            ),
          },
        });
      })
      .catch((e) => {
        if (!activo) return;
        setResultado({
          paradas,
          error:
            e instanceof ErrorDeRuta
              ? e.message
              : 'No pudimos preparar el recorrido. Revisá las paradas.',
        });
      });
    return () => {
      activo = false;
    };
  }, [calculando, paradas]);

  function volver() {
    if (enMapa) mostrarMapa(false);
    else if (editando === null || paradas.every((p) => !p)) cerrar();
    else if (!paradas[0] && editando === 0) editar(paradas.length - 1);
    else editar(null);
  }

  function elegir(nombre: string, coordenada: Coordenada, privado = false) {
    avisar('');
    guardarAnterior(undefined);
    if (editando === null) return;
    // No incluir las etiquetas privadas Hogar/Trabajo en la publicación.
    const parada = { nombre: privado ? nombreDeCoordenada(coordenada) : nombre, coordenada };
    setParadas(paradas.map((p, i) => (i === editando ? parada : p)));
    mostrarMapa(false);
    editar(editando === paradas.length - 1 && !paradas[0] ? 0 : null);
  }

  if (!yo) return null;
  return (
    <Modal visible animationType="slide" onRequestClose={volver}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' && editando === null ? 'padding' : undefined}
        style={{ flex: 1, backgroundColor: c.background }}>
        {enMapa ? (
          <>
            <View style={{ flex: 1, marginTop: insets.top }}>
              <Mapa
                marcas={[]}
                onVerAlertas={async () => {}}
                onCalle={async () => {}}
                onListo={async () => {}}
                ubicacion={ubicacion}
                destino={punto}
                yendo={false}
                ruta={null}
                vistaAerea={false}
                conductor={null}
                inicio={null}
                sinMovimiento
                margenArriba={0}
                margenAbajo={0}
                setDestino={marcar}
              />
            </View>
            <View style={{ padding: Spacing.three, paddingBottom: insets.bottom + Spacing.two }}>
              <ThemedText numberOfLines={2}>
                {punto?.nombre ??
                  (Platform.OS === 'web'
                    ? 'Hacé clic en el mapa.'
                    : 'Mantené apretado un punto del mapa.')}
              </ThemedText>
              {punto && (
                <Button
                  titulo="Usar este punto"
                  onPress={() => elegir(punto.nombre, punto.coordenada)}
                />
              )}
              <Button compacto variante="texto" titulo="Volver al buscador" onPress={volver} />
            </View>
          </>
        ) : editando !== null ? (
          <BuscadorDeDirecciones
            key={editando}
            etiquetaBusqueda={editando === 0 ? '¿De dónde salís?' : undefined}
            ubicacion={paradas[0]?.coordenada ?? ubicacion}
            onCerrar={volver}
            onEncontrada={elegir}
            onElegirEnMapa={() => {
              marcar(paradas[editando]);
              mostrarMapa(true);
            }}
          />
        ) : (
          <ScrollView
            scrollEnabled={!tocandoMapa}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{
              paddingTop: insets.top + Spacing.three,
              paddingHorizontal: Spacing.three,
              paddingBottom: insets.bottom + Spacing.four,
              gap: Spacing.three,
            }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <ThemedText type="subtitle" style={{ flex: 1 }}>
                {ruta
                  ? 'Compartir ruta'
                  : inicial === 'grabar'
                    ? 'Grabar recorrido'
                    : 'Revisá tu ruta'}
              </ThemedText>
              <Button compacto variante="texto" titulo="Cancelar" onPress={cerrar} />
            </View>
            {ruta ? (
              <Composer yo={yo} ruta={ruta} alPublicar={cerrar} />
            ) : props.inicial === 'grabar' ? (
              <>
                <ThemedText>
                  Dejá el mapa abierto durante el recorrido. Al terminar, vas a poder revisar el
                  trazado antes de publicarlo. Evitá empezar o terminar en tu casa o trabajo.
                </ThemedText>
                <ThemedText themeColor="textSecondary">
                  El GPS se usa en primer plano. Si descartás la grabación, se pierde.
                </ThemedText>
                <Button titulo="Empezar a grabar" onPress={props.grabar} />
              </>
            ) : (
              <>
                {paradas.map((p, i) => (
                  <View key={i} style={{ gap: Spacing.one }}>
                    <ThemedText type="smallBold">{i === 0 ? 'Origen' : 'Destino'}</ThemedText>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <Button
                        titulo={p?.nombre || 'Buscar dirección'}
                        variante="secundario"
                        style={{ flex: 1 }}
                        deshabilitado={ajustando}
                        onPress={() => editar(i)}
                      />
                    </View>
                  </View>
                ))}
                {previa && (
                  <>
                    <ThemedText type="small" themeColor="textSecondary">
                      {sinEditor
                        ? 'No se pudo abrir el mapa interactivo.'
                        : 'Arrastrá la línea a otra calle. Podés mover los puntos blancos para ajustar el camino.'}
                    </ThemedText>
                    <RutaAdjunta
                      ruta={previa}
                      editor={
                        editor ? (
                          <View
                            style={StyleSheet.absoluteFill}
                            onTouchStart={() => setTocandoMapa(true)}
                            onTouchEnd={(e) => {
                              if (!e.nativeEvent.touches.length) setTocandoMapa(false);
                            }}
                            onTouchCancel={() => setTocandoMapa(false)}>
                            {editor}
                          </View>
                        ) : undefined
                      }
                    />
                  </>
                )}
                {anterior && (
                  <Button
                    compacto
                    variante="texto"
                    titulo="Deshacer ajuste"
                    deshabilitado={ajustando}
                    onPress={() => {
                      avisar('');
                      setResultado({ paradas, borrador: anterior });
                      guardarAnterior(undefined);
                    }}
                  />
                )}
                {!!(error || falloAjuste) && (
                  <ThemedText accessibilityLiveRegion="polite" style={{ color: c.danger }}>
                    {error || falloAjuste}
                  </ThemedText>
                )}
                <Button
                  titulo={
                    error
                      ? 'Reintentar cálculo'
                      : ajustando
                        ? 'Ajustando camino…'
                        : calculando
                          ? 'Calculando ruta…'
                          : 'Agregar ruta a la publicación'
                  }
                  onPress={() => {
                    if (error) setResultado(undefined);
                    else if (borrador && props.inicial === 'planificar') props.adjuntar(borrador);
                  }}
                  cargando={calculando || ajustando}
                  deshabilitado={ajustando || (!previa && !error)}
                />
              </>
            )}
          </ScrollView>
        )}
      </KeyboardAvoidingView>
    </Modal>
  );
}
