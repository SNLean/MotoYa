/**
 * Lo que la función `mandar-codigo` hace con los datos, aparte de Deno para que
 * Jest y tsc lo revisen: leer la sesión del token y armar el mail con el código
 * (decisión docs/decisiones/0029).
 */

/** Quién manda los mails de la app (decisión docs/decisiones/0013). */
export const REMITENTE = 'no-reply@motosargentina.com';
export const SERVIDOR_SMTP = { host: 'smtp.hostinger.com', port: 465, secure: true } as const;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** La sesión de Supabase del token (`session_id`), o null si no viene o no es válida. */
export function sesionDelToken(claims: unknown): string | null {
  if (typeof claims !== 'object' || claims === null) return null;
  const sesion = (claims as Record<string, unknown>).session_id;
  return typeof sesion === 'string' && UUID.test(sesion) ? sesion : null;
}

/** El mail con el código: corto, sin enlaces que se puedan imitar, y con a quién escribir. */
export function armarMail(codigo: string): { asunto: string; texto: string; html: string } {
  if (!/^\d{6}$/.test(codigo)) throw new Error('El código tiene que tener 6 cifras.');
  const texto = [
    `Tu código para entrar a MotoYa es ${codigo}.`,
    '',
    'Vence en 10 minutos. No se lo pases a nadie: MotoYa nunca te lo va a pedir.',
    'Si no estabas entrando vos, cambiá tu contraseña.',
    '',
    'Este mail lo manda una casilla que no recibe respuestas. Por tus datos personales, escribí a privacidad@motosargentina.com.',
  ].join('\n');
  const html = `<!doctype html><html lang="es"><body style="font-family:Arial,sans-serif;color:#1a1a1a">
<p>Tu código para entrar a MotoYa es:</p>
<p style="font-size:32px;font-weight:bold;letter-spacing:6px">${codigo}</p>
<p>Vence en 10 minutos. No se lo pases a nadie: MotoYa nunca te lo va a pedir.<br>Si no estabas entrando vos, cambiá tu contraseña.</p>
<p style="color:#555;font-size:13px">Este mail lo manda una casilla que no recibe respuestas. Por tus datos personales, escribí a privacidad@motosargentina.com.</p>
</body></html>`;
  return { asunto: `${codigo} es tu código de MotoYa`, texto, html };
}
