/**
 * Función de Supabase `calcular-ruta`: pide a Google la ruta en moto entre las
 * paradas de la pestaña Mapa. Existe para que la clave de Google quede en el
 * servidor y no en la app, y para que solo la use quien tiene sesión
 * (decisión docs/decisiones/0015). No guarda nada ni escribe las coordenadas
 * en los registros.
 *
 * Secreto: `GOOGLE_MAPS_SERVER_API_KEY` (ver docs/mapa-y-ubicacion.md).
 */
import { withSupabase } from 'npm:@supabase/server@1';

import {
  CAMPOS_DE_GOOGLE,
  leerPedido,
  leerRespuestaDeGoogle,
  pedidoParaGoogle,
  URL_DE_GOOGLE,
} from './ruta.ts';

const responder = (estado: number, cuerpo: unknown) => Response.json(cuerpo, { status: estado });

Deno.serve(
  withSupabase({ auth: 'user' }, async (req, ctx) => {
    // Una clave vieja `anon` también es un JWT válido, pero no es una persona.
    if (!ctx.userClaims?.id) return responder(401, { error: 'sin-sesion' });
    if (req.method !== 'POST') return responder(405, { error: 'metodo' });

    const clave = Deno.env.get('GOOGLE_MAPS_SERVER_API_KEY');
    if (!clave) return responder(503, { error: 'sin-clave' });

    const tramos = leerPedido(await req.json().catch(() => null));
    if (!tramos) return responder(400, { error: 'pedido-invalido' });

    const respuesta = await fetch(URL_DE_GOOGLE, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': clave,
        'X-Goog-FieldMask': CAMPOS_DE_GOOGLE,
      },
      body: JSON.stringify(pedidoParaGoogle(tramos)),
    }).catch(() => null);

    if (!respuesta?.ok) {
      // Solo el estado: el cuerpo de Google puede repetir las coordenadas.
      console.error('calcular-ruta: Google respondió', respuesta?.status ?? 'sin conexión');
      return responder(502, { error: 'google' });
    }

    const ruta = leerRespuestaDeGoogle(await respuesta.json().catch(() => null));
    if (!ruta) return responder(404, { error: 'sin-ruta' });
    return responder(200, ruta);
  }),
);
