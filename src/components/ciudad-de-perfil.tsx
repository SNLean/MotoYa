import { useState } from 'react';
import { ScrollView } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { PanelInferior } from '@/components/ui/panel-inferior';
import { TextField } from '@/components/ui/text-field';
import { Spacing } from '@/constants/theme';
import { supabase } from '@/lib/supabase';
import { useAppStore } from '@/store/app-store';
import type { MiPerfil } from '@/types/models';

const provincias = [
  'Buenos Aires',
  'CABA',
  'Catamarca',
  'Chaco',
  'Chubut',
  'Córdoba',
  'Corrientes',
  'Entre Ríos',
  'Formosa',
  'Jujuy',
  'La Pampa',
  'La Rioja',
  'Mendoza',
  'Misiones',
  'Neuquén',
  'Río Negro',
  'Salta',
  'San Juan',
  'San Luis',
  'Santa Cruz',
  'Santa Fe',
  'Santiago del Estero',
  'Tierra del Fuego',
  'Tucumán',
];

export function CiudadDePerfil({ yo }: { yo: MiPerfil }) {
  const [ciudad, editar] = useState<string | null>(null);
  const [provincia, elegir] = useState('');
  const [seleccionando, seleccionar] = useState(false);
  const valor = ciudad?.trim() ? [ciudad.trim(), provincia].filter(Boolean).join(', ') : null;
  const demasiadoLargo = (valor?.length ?? 0) > 60;
  const [guardando, guardar] = useState(false);
  const [error, fallo] = useState(false);

  async function confirmar() {
    if (!supabase || guardando || ciudad === null || demasiadoLargo) return;
    guardar(true);
    fallo(false);
    try {
      const { error } = await supabase
        .from('perfiles')
        .update({ ciudad: valor })
        .eq('id', yo.id)
        .select('id')
        .single();
      if (error) throw error;
      const actual = useAppStore.getState().yo;
      if (actual?.id === yo.id) {
        useAppStore.setState({ yo: { ...actual, ciudad: valor ?? undefined } });
        editar(null);
      }
    } catch {
      fallo(true);
    } finally {
      guardar(false);
    }
  }

  if (ciudad === null)
    return (
      <Button
        compacto
        variante="texto"
        titulo={yo.ciudad ? 'Editar ciudad' : 'Agregar ciudad'}
        onPress={() => {
          fallo(false);
          const actual = yo.ciudad ?? '';
          const zona = provincias.find((p) => actual.endsWith(`, ${p}`));
          elegir(zona ?? '');
          editar(zona ? actual.slice(0, -zona.length - 2) : actual);
        }}
      />
    );
  return (
    <Card style={{ gap: Spacing.two }}>
      <TextField
        etiqueta="Ciudad pública (opcional)"
        value={ciudad}
        onChangeText={editar}
        maxLength={60}
        placeholder="Ej. Rosario"
        editable={!guardando}
      />
      <Button
        titulo={provincia || 'Elegir provincia (opcional)'}
        variante="secundario"
        deshabilitado={guardando || !ciudad.trim()}
        onPress={() => seleccionar(true)}
      />
      {seleccionando && (
        <PanelInferior cerrar={() => seleccionar(false)}>
          <ThemedText type="defaultBold">Provincia pública</ThemedText>
          <ScrollView>
            {['', ...provincias].map((p) => (
              <Button
                key={p}
                titulo={p || 'Sin provincia'}
                variante={provincia === p ? 'secundario' : 'texto'}
                onPress={() => {
                  elegir(p);
                  seleccionar(false);
                }}
              />
            ))}
          </ScrollView>
          <Button titulo="Cancelar" variante="texto" onPress={() => seleccionar(false)} />
        </PanelInferior>
      )}
      <ThemedText type="small" themeColor="textSecondary">
        La ciudad y la provincia se muestran en tu perfil y sirven para elegir publicidad de tu
        zona. Borrá la ciudad para quitar ambas.
      </ThemedText>
      {demasiadoLargo && (
        <ThemedText themeColor="danger">
          Acortá la ciudad. El total no puede superar 60 caracteres.
        </ThemedText>
      )}
      {error && <ThemedText themeColor="danger">No pudimos guardar tu ciudad.</ThemedText>}
      <Button
        titulo="Guardar ciudad"
        compacto
        cargando={guardando}
        deshabilitado={demasiadoLargo}
        onPress={confirmar}
      />
      <Button
        titulo="Cancelar"
        compacto
        variante="texto"
        deshabilitado={guardando}
        onPress={() => editar(null)}
      />
    </Card>
  );
}
