/**
 * Función de Supabase `mandar-codigo`: manda por mail el código de 6 cifras que
 * confirma el ingreso de la sesión de quien llama (decisión docs/decisiones/0029).
 * El código lo genera la base (`nuevo_codigo_de_ingreso`, solo con la clave
 * secreta), que guarda solo su hash; acá se manda y se olvida. Nunca se escribe
 * en los registros.
 *
 * Secreto: `SMTP_CONTRASENA`, la contraseña de no-reply@motosargentina.com.
 */
import { withSupabase } from 'npm:@supabase/server@1';
import nodemailer from 'npm:nodemailer@6.10.1';

import { armarMail, REMITENTE, SERVIDOR_SMTP, sesionDelToken } from './mail.ts';

const responder = (estado: number, cuerpo: unknown) => Response.json(cuerpo, { status: estado });

Deno.serve(
  withSupabase({ auth: 'user' }, async (req, ctx) => {
    const persona = ctx.userClaims?.id;
    const email = ctx.userClaims?.email;
    const sesion = sesionDelToken(ctx.jwtClaims);
    if (!persona || !email || !sesion) return responder(401, { error: 'sin-sesion' });
    if (req.method !== 'POST') return responder(405, { error: 'metodo' });

    const contrasena = Deno.env.get('SMTP_CONTRASENA')?.trim();
    if (!contrasena) {
      console.error('mandar-codigo: falta el secreto SMTP_CONTRASENA');
      return responder(503, { error: 'sin-configurar' });
    }

    const { data: codigo, error } = await ctx.supabaseAdmin.rpc('nuevo_codigo_de_ingreso', {
      persona,
      sesion,
    });
    if (error) {
      console.error(`mandar-codigo: no se pudo generar el código (${error.code})`);
      return responder(503, { error: 'base' });
    }
    if (typeof codigo !== 'string') return responder(429, { error: 'muchos-codigos' });

    const mail = armarMail(codigo);
    try {
      const transporte = nodemailer.createTransport({
        ...SERVIDOR_SMTP,
        auth: { user: REMITENTE, pass: contrasena },
      });
      await transporte.sendMail({
        from: `MotoYa <${REMITENTE}>`,
        to: email,
        subject: mail.asunto,
        text: mail.texto,
        html: mail.html,
      });
    } catch (e) {
      // Solo el tipo de error: nunca el mail de la persona ni el código.
      console.error(
        `mandar-codigo: falló el envío (${e instanceof Error ? e.name : 'desconocido'})`,
      );
      return responder(502, { error: 'mail' });
    }
    return responder(200, { ok: true });
  }),
);
