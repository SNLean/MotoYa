import { createClient } from '@supabase/supabase-js';
import nodemailer from 'nodemailer';
import { REMITENTE, SERVIDOR_SMTP } from '../mandar-codigo/mail.ts';

declare const EdgeRuntime: { waitUntil(tarea: Promise<void>): void };

const instrucciones = {
  desactivar: 'desactivar tu cuenta durante un máximo de 360 días',
  recuperar: 'recuperar tu cuenta desactivada',
  eliminar: 'eliminar definitivamente tu cuenta y sus datos. Esta acción no se puede deshacer',
};
type Accion = keyof typeof instrucciones;

const headers = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Cache-Control': 'no-store',
};
function responder(status: number, error?: string) {
  return Response.json(error ? { error } : { ok: true }, { status, headers });
}

const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

async function gestionar(email: string, accion: Accion, codigo: string | null) {
  const { data, error } = await admin.rpc('gestionar_cuenta', { correo: email, accion, codigo });
  if (error) throw error;
  return data as string | null;
}

async function enviar(email: string, accion: Accion, pass: string) {
  const codigo = await gestionar(email, accion, null);
  if (!codigo) return;
  const smtp = nodemailer.createTransport({ ...SERVIDOR_SMTP, auth: { user: REMITENTE, pass } });
  await smtp.sendMail({
    from: `MotoYa <${REMITENTE}>`,
    to: { name: '', address: email },
    subject: `MotoYa: código para ${accion} tu cuenta`,
    text: `Código para ${instrucciones[accion]}:\n\n${codigo}\n\nVence en 10 minutos. No lo compartas. Si no lo pediste, ignorá este mensaje.`,
  });
}

async function purgar(persona: string) {
  // Acotar el trabajo por invocación. Si falla o queda otro lote, cron reintenta.
  for (let lote = 0; lote < 10; lote++) {
    const { data, error } = await admin.rpc('purgar_cuenta', { persona });
    if (error) throw error;
    const objetos: { bucket: string; ruta: string }[] = data;
    if (!objetos.length) return;
    for (const bucket of new Set(objetos.map((o) => o.bucket))) {
      const rutas = objetos.filter((o) => o.bucket === bucket).map((o) => o.ruta);
      const resultado = await admin.storage.from(bucket).remove(rutas);
      if (resultado.error) throw resultado.error;
    }
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  if (req.method !== 'POST') return responder(405, 'metodo');
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== 'object') return responder(400, 'datos');
  try {
    if (typeof body.turno === 'string' && /^[a-f0-9-]{36}$/.test(body.turno)) {
      const { data, error } = await admin.rpc('tomar_purga', { ticket: body.turno });
      if (error || !data) return responder(403, 'turno');
      await purgar(data);
      return responder(200);
    }
    const { accion, codigo } = body;
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    if (
      typeof accion !== 'string' || !Object.hasOwn(instrucciones, accion) ||
      email.length > 254 || !/^[^\s@,;<>:]+@[^\s@,;<>:]+\.[^\s@,;<>:]+$/.test(email) ||
      (codigo !== undefined && (typeof codigo !== 'string' || !/^\d{6}$/.test(codigo)))
    ) return responder(400, 'datos');

    if (codigo === undefined) {
      const pass = Deno.env.get('SMTP_CONTRASENA')?.trim();
      if (!pass) return responder(503, 'no-disponible');
      // La respuesta y su tiempo no dependen de la cuenta, el límite ni el SMTP.
      EdgeRuntime.waitUntil(enviar(email, accion as Accion, pass).catch(() => {
        console.error('gestion-cuenta: falló el envío');
      }));
      return responder(200);
    }
    const persona = await gestionar(email, accion as Accion, codigo);
    if (!persona) return responder(400, 'incorrecto');
    if (accion === 'eliminar') {
      // La baja irreversible ya se confirmó. No pedir otro código si falla Storage.
      await purgar(persona).catch(() => console.error('gestion-cuenta: purga pendiente'));
    }
    return responder(200);
  } catch {
    return responder(503, 'no-disponible');
  }
});
