/**
 * Función de Supabase `calcular-ruta`: pide la ruta en moto entre las paradas de
 * la pestaña Mapa o de un pedido, y le suma el precio sugerido. Existe para que
 * las claves queden en el servidor y no en la app, y para que solo la use quien
 * tiene sesión (decisión docs/decisiones/0016). La calcula Stadia Maps o el
 * Valhalla propio, según el interruptor `PROVEEDOR_DE_RUTAS` (decisión
 * docs/decisiones/0019). Cada persona tiene un tope de pedidos por hora
 * (`gastar_pedido_de_ruta`, supabase/schemas/limite_de_rutas.sql). No guarda las
 * coordenadas ni las escribe en los registros.
 *
 * Secretos: `STADIA_MAPS_API_KEY` y, para el Valhalla propio,
 * `PROVEEDOR_DE_RUTAS`, `VALHALLA_URL` y `VALHALLA_TOKEN` (ver
 * docs/motoya-maps.md).
 */
import { withSupabase } from 'npm:@supabase/server@1';

import {
  calcularRuta,
  leerPedido,
  lineaDeRegistro,
  proveedoresDeRuta,
  respuestaParaLaApp,
} from './ruta.ts';

const responder = (estado: number, cuerpo: unknown) => Response.json(cuerpo, { status: estado });

Deno.serve(
  withSupabase({ auth: 'user' }, async (req, ctx) => {
    // Una clave vieja `anon` también es un JWT válido, pero no es una persona.
    if (!ctx.userClaims?.id) return responder(401, { error: 'sin-sesion' });
    if (req.method !== 'POST') return responder(405, { error: 'metodo' });

    const { proveedores, malConfigurado } = proveedoresDeRuta((nombre) => Deno.env.get(nombre));
    if (malConfigurado) {
      console.error(
        'calcular-ruta: PROVEEDOR_DE_RUTAS pide un proveedor sin VALHALLA_URL (https) o VALHALLA_TOKEN; se usa Stadia',
      );
    }
    if (!proveedores.length) return responder(503, { error: 'sin-clave' });

    const tramos = leerPedido(await req.json().catch(() => null));
    if (!tramos) return responder(400, { error: 'pedido-invalido' });

    // El tope se cuenta en la base, con la sesión de quien pide. Si no se puede contar, no se
    // pide la ruta: mejor una ruta menos que créditos sin control.
    const { data: hayCupo, error: errorDelTope } = await ctx.supabase.rpc('gastar_pedido_de_ruta');
    if (errorDelTope) {
      console.error(`calcular-ruta: no se pudo contar el pedido (${errorDelTope.code})`);
      return responder(503, { error: 'tope-no-disponible' });
    }
    if (hayCupo !== true) return responder(429, { error: 'tope' });

    const resultado = await calcularRuta(proveedores, tramos);
    // Quién contestó, su estado y cuánto tardó: nunca las coordenadas.
    if (resultado.tipo === 'falla') console.error(lineaDeRegistro(resultado));
    else console.log(lineaDeRegistro(resultado));

    const { estado, cuerpo } = respuestaParaLaApp(resultado);
    return responder(estado, cuerpo);
  }),
);
