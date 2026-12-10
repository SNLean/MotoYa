import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { FormScreen } from '@/components/form-screen';
import { PedidoCard } from '@/components/pedido-card';
import { SugerirPrecio } from '@/components/sugerir-precio';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { EmptyState } from '@/components/ui/empty-state';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { TextField } from '@/components/ui/text-field';
import { Spacing } from '@/constants/theme';
import { hayErrores, soloDigitos, validarPrecio, validarRequerido } from '@/lib/validacion';
import { vibrarExito } from '@/lib/vibracion';
import { avisarError, conAviso } from '@/lib/avisos';
import { useAppStore } from '@/store/app-store';
import type { TipoPedido } from '@/types/models';

type Seccion = 'pedir' | 'mios' | 'llevar';

export default function ViajesScreen() {
  const [seccion, setSeccion] = useState<Seccion>('pedir');
  const yo = useAppStore((s) => s.yo);
  const pedidos = useAppStore((s) => s.pedidos);
  if (!yo) return null;

  const disponibles = pedidos.filter((p) => p.estado === 'buscando' && p.solicitanteId !== yo.id);

  return (
    <FormScreen>
      <SegmentedControl
        opciones={[
          { valor: 'pedir', etiqueta: 'Pedir' },
          { valor: 'mios', etiqueta: 'Mis pedidos' },
          {
            valor: 'llevar',
            etiqueta: 'Llevar',
            contador: yo.moto ? disponibles.length : undefined,
          },
        ]}
        valor={seccion}
        onCambiar={setSeccion}
      />
      {seccion === 'pedir' ? <NuevoPedido onCreado={() => setSeccion('mios')} /> : null}
      {seccion === 'mios' ? <MisPedidos /> : null}
      {seccion === 'llevar' ? <ParaLlevar /> : null}
    </FormScreen>
  );
}

function NuevoPedido({ onCreado }: { onCreado: () => void }) {
  const crearPedido = useAppStore((s) => s.crearPedido);
  const [tipo, setTipo] = useState<TipoPedido>('viaje');
  const [origen, setOrigen] = useState('');
  const [destino, setDestino] = useState('');
  const [detalle, setDetalle] = useState('');
  const [precio, setPrecio] = useState('');
  const [errores, setErrores] = useState<Record<string, string | undefined>>({});

  const [pidiendo, setPidiendo] = useState(false);

  const solicitar = async () => {
    const nuevos = {
      origen: validarRequerido(origen, '¿Desde dónde?', 80) ?? undefined,
      destino: validarRequerido(destino, '¿Hasta dónde?', 80) ?? undefined,
      detalle:
        tipo === 'paquete'
          ? (validarRequerido(detalle, 'Contá qué enviás.', 140) ?? undefined)
          : undefined,
      precio: validarPrecio(precio) ?? undefined,
    };
    setErrores(nuevos);
    if (hayErrores(nuevos)) return;
    setPidiendo(true);
    try {
      await crearPedido({
        tipo,
        origen: origen.trim(),
        destino: destino.trim(),
        detalle: detalle.trim(),
        precioOfrecido: Number(soloDigitos(precio)),
      });
    } catch (error) {
      avisarError(error);
      return;
    } finally {
      setPidiendo(false);
    }
    setOrigen('');
    setDestino('');
    setDetalle('');
    setPrecio('');
    onCreado();
  };

  return (
    <View style={styles.seccion}>
      <View style={styles.fila}>
        <Chip
          texto="Viaje"
          icono="moto"
          seleccionado={tipo === 'viaje'}
          onPress={() => setTipo('viaje')}
        />
        <Chip
          texto="Paquete"
          icono="paquete"
          seleccionado={tipo === 'paquete'}
          onPress={() => setTipo('paquete')}
        />
      </View>
      <TextField
        etiqueta="Desde"
        placeholder="Barrio, calle o punto de encuentro"
        value={origen}
        onChangeText={setOrigen}
        error={errores.origen}
      />
      <TextField
        etiqueta="Hasta"
        placeholder="¿A dónde vas?"
        value={destino}
        onChangeText={setDestino}
        error={errores.destino}
      />
      <TextField
        etiqueta={tipo === 'paquete' ? '¿Qué enviás?' : 'Aclaraciones (opcional)'}
        placeholder={tipo === 'paquete' ? 'Ej.: caja chica de 2 kg' : 'Ej.: tengo casco propio'}
        value={detalle}
        onChangeText={setDetalle}
        error={errores.detalle}
      />
      <TextField
        etiqueta="¿Cuánto ofrecés?"
        placeholder="En pesos"
        value={precio}
        onChangeText={setPrecio}
        error={errores.precio}
        ayuda="Quien tenga moto y le sirva el recorrido puede aceptarlo."
        keyboardType="number-pad"
      />
      <SugerirPrecio
        origen={origen}
        destino={destino}
        onSugerido={(sugerido) => {
          setPrecio(String(sugerido));
          setErrores((anteriores) => ({ ...anteriores, precio: undefined }));
        }}
      />
      <Button
        titulo={tipo === 'viaje' ? 'Pedir viaje' : 'Enviar paquete'}
        cargando={pidiendo}
        onPress={solicitar}
      />
      <ThemedText type="caption" themeColor="textSecondary">
        MotoYa conecta personas de la comunidad. Acordá los detalles por chat antes de salir.
      </ThemedText>
    </View>
  );
}

function MisPedidos() {
  const router = useRouter();
  const miId = useAppStore((s) => s.yo?.id);
  const pedidos = useAppStore((s) => s.pedidos);
  const cancelarPedido = conAviso(useAppStore((s) => s.cancelarPedido));
  const abrirChatDirecto = useAppStore((s) => s.abrirChatDirecto);
  const mios = pedidos.filter((p) => p.solicitanteId === miId);

  const chatCon = async (personaId: string) => {
    try {
      const id = await abrirChatDirecto(personaId);
      router.push({ pathname: '/chat/[id]', params: { id } });
    } catch (error) {
      avisarError(error);
    }
  };

  if (!mios.length) {
    return (
      <EmptyState
        icono="moto"
        titulo="No hiciste pedidos"
        descripcion="Pedí un viaje o mandá un paquete desde la pestaña Pedir."
      />
    );
  }

  return (
    <View style={styles.seccion}>
      {mios.map((pedido) => (
        <PedidoCard key={pedido.id} pedido={pedido}>
          {pedido.estado === 'buscando' ? (
            <Button
              titulo="Cancelar pedido"
              variante="peligro"
              compacto
              onPress={() => cancelarPedido(pedido.id)}
            />
          ) : null}
          {pedido.estado === 'aceptado' && pedido.conductorId ? (
            <Button
              titulo="Abrir chat"
              icono="chats"
              compacto
              onPress={() => chatCon(pedido.conductorId ?? '')}
            />
          ) : null}
        </PedidoCard>
      ))}
    </View>
  );
}

function ParaLlevar() {
  const router = useRouter();
  const yo = useAppStore((s) => s.yo);
  const pedidos = useAppStore((s) => s.pedidos);
  const aceptarPedido = useAppStore((s) => s.aceptarPedido);
  const terminarPedido = conAviso(useAppStore((s) => s.terminarPedido));
  const abrirChatDirecto = useAppStore((s) => s.abrirChatDirecto);
  if (!yo) return null;

  if (!yo.moto) {
    return (
      <EmptyState
        icono="moto"
        titulo="Necesitás una moto para llevar pedidos"
        descripcion="Sumá tu moto en tu perfil y vas a poder llevar viajes y paquetes de la comunidad.">
        <Button titulo="Sumar mi moto" compacto onPress={() => router.push('/editar-moto')} />
      </EmptyState>
    );
  }

  const visibles = pedidos.filter(
    (p) => p.solicitanteId !== yo.id && (p.estado === 'buscando' || p.conductorId === yo.id),
  );
  if (!visibles.length) {
    return (
      <EmptyState
        icono="paquete"
        titulo="No hay pedidos por ahora"
        descripcion="Cuando alguien pida un viaje o un envío, aparece acá."
      />
    );
  }

  const chatCon = async (personaId: string) => {
    try {
      const id = await abrirChatDirecto(personaId);
      router.push({ pathname: '/chat/[id]', params: { id } });
    } catch (error) {
      avisarError(error);
    }
  };

  return (
    <View style={styles.seccion}>
      {visibles.map((pedido) => (
        <PedidoCard key={pedido.id} pedido={pedido} mostrarSolicitante>
          {pedido.estado === 'buscando' ? (
            <Button
              titulo={pedido.tipo === 'viaje' ? 'Te llevo' : 'Lo llevo'}
              icono="check"
              compacto
              onPress={async () => {
                try {
                  await aceptarPedido(pedido.id);
                  vibrarExito();
                } catch (error) {
                  avisarError(error);
                }
              }}
            />
          ) : (
            <View style={styles.fila}>
              <Button
                titulo="Abrir chat"
                icono="chats"
                variante="secundario"
                compacto
                onPress={() => chatCon(pedido.solicitanteId)}
              />
              {pedido.estado === 'aceptado' ? (
                <Button
                  titulo={pedido.tipo === 'viaje' ? 'Llegamos' : 'Lo entregué'}
                  icono="check"
                  compacto
                  onPress={() => {
                    terminarPedido(pedido.id);
                    vibrarExito();
                  }}
                />
              ) : null}
            </View>
          )}
        </PedidoCard>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  seccion: {
    gap: Spacing.three,
  },
  fila: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
});
