/**
 * Función de Supabase `calcular-ruta`: pide a Stadia Maps la ruta en moto entre
 * las paradas de la pestaña Mapa. Existe para que la clave de Stadia quede en el
 * servidor y no en la app, y para que solo la use quien tiene sesión
 * (decisión docs/decisiones/0016). No guarda nada ni escribe las coordenadas
 * en los registros.
 *
 * Secreto: `STADIA_MAPS_API_KEY` (ver docs/mapa-y-ubicacion.md).
 */
import { withSupabase } from 'npm:@supabase/server@1';

import {
  esSinCamino,
  leerPedido,
  leerRespuestaDeStadia,
  pedidoParaStadia,
  URL_DE_STADIA,
} from './ruta.ts';

const responder = (estado: number, cuerpo: unknown) => Response.json(cuerpo, { status: estado });

Deno.serve(
  withSupabase({ auth: 'user' }, async (req, ctx) => {
    // Una clave vieja `anon` también es un JWT válido, pero no es una persona.
    if (!ctx.userClaims?.id) return responder(401, { error: 'sin-sesion' });
    if (req.method !== 'POST') return responder(405, { error: 'metodo' });

    const clave = Deno.env.get('STADIA_MAPS_API_KEY');
    if (!clave) return responder(503, { error: 'sin-clave' });

    const tramos = leerPedido(await req.json().catch(() => null));
    if (!tramos) return responder(400, { error: 'pedido-invalido' });

    const respuesta = await fetch(URL_DE_STADIA, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Stadia-Auth ${clave}` },
      body: JSON.stringify(pedidoParaStadia(tramos)),
    }).catch(() => null);

    if (!respuesta?.ok) {
      const cuerpo: unknown = await respuesta?.json().catch(() => null);
      if (esSinCamino(cuerpo)) return responder(404, { error: 'sin-ruta' });
      // Solo el estado: el cuerpo de Stadia puede repetir las coordenadas.
      console.error('calcular-ruta: Stadia respondió', respuesta?.status ?? 'sin conexión');
      return responder(502, { error: 'proveedor' });
    }

    const ruta = leerRespuestaDeStadia(await respuesta.json().catch(() => null));
    if (!ruta) return responder(404, { error: 'sin-ruta' });
    return responder(200, ruta);
  }),
);
