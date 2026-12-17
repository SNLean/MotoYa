import { useState } from 'react';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Confirmacion } from '@/components/ui/confirmacion';
import { refrescarFotoPerfil, useImagenPerfil } from '@/hooks/use-foto-perfil';
import { elegirFotoPerfil, guardarFotoPerfil } from '@/lib/datos/fotos-perfil';
import { useAppStore } from '@/store/app-store';

export function EditarFotoPerfil({ id }: { id: string }) {
  const foto = useImagenPerfil(id);
  const [confirmar, mostrar] = useState<string>();
  const [ocupado, marcarOcupado] = useState(false);
  const [error, avisar] = useState(false);

  async function cambiar(borrar: boolean) {
    if (ocupado) return;
    avisar(false);
    try {
      const nueva = borrar ? null : await elegirFotoPerfil();
      if (nueva === undefined || useAppStore.getState().yo?.id !== id) return;
      marcarOcupado(true);
      try {
        await guardarFotoPerfil(id, borrar ? confirmar : foto?.version, nueva);
      } finally {
        refrescarFotoPerfil(id);
      }
    } catch {
      avisar(true);
    } finally {
      marcarOcupado(false);
      mostrar(undefined);
    }
  }

  return (
    <>
      <Button
        compacto
        variante="secundario"
        icono="camara"
        titulo={foto ? 'Cambiar foto de perfil' : 'Agregar foto de perfil'}
        cargando={ocupado}
        onPress={() => cambiar(false)}
      />
      {foto && (
        <Button
          compacto
          variante="texto"
          icono="borrar"
          titulo="Quitar foto"
          deshabilitado={ocupado}
          onPress={() => mostrar(foto.version)}
        />
      )}
      {error && (
        <ThemedText themeColor="danger" accessibilityRole="alert">
          No pudimos completar el cambio. Revisá tu foto e intentá de nuevo.
        </ThemedText>
      )}
      <Confirmacion
        visible={!!confirmar}
        titulo="¿Quitar tu foto de perfil?"
        mensaje="Se volverán a mostrar tus iniciales."
        confirmar="Quitar"
        cargando={ocupado}
        onCancelar={() => mostrar(undefined)}
        onConfirmar={() => cambiar(true)}
      />
    </>
  );
}
