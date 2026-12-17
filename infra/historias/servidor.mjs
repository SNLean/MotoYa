import { randomUUID } from 'node:crypto';
import { mkdir, open, readdir, rename, rm, stat, unlink } from 'node:fs/promises';
import { createServer } from 'node:http';
import { join, resolve } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { comprimir, MedioInvalido, tipoAdmitido } from './medios.mjs';

const uuid = '[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}';
const idValido = new RegExp(`^${uuid}$`, 'i');
const rutaHistoria = new RegExp(`^/historias/(${uuid})(/miniatura)?$`, 'i');
const directorioGestionado = new RegExp(`^(\\.carga-)?(${uuid})$`);
const maxBytes = 150 * 1024 * 1024;
const hora = 60 * 60_000;

class ErrorHTTP extends Error {
  constructor(estado, codigo) {
    super(codigo);
    this.estado = estado;
  }
}

function json(res, estado, contenido) {
  res.writeHead(estado, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(contenido));
}

function credencial(req) {
  const token = /^Bearer ([\w-]+\.[\w-]+\.[\w-]+)$/i.exec(req.headers.authorization ?? '')?.[1];
  if (!token) throw new ErrorHTTP(401, 'credencial_requerida');
  return token;
}

function valorBooleano(valor) {
  if (typeof valor !== 'boolean') throw new ErrorHTTP(502, 'respuesta_supabase_invalida');
  return valor;
}

function rangoBytes(cabecera, total) {
  const rango = /^bytes=(\d*)-(\d*)$/i.exec(cabecera);
  if (!rango || (!rango[1] && !rango[2]) || total === 0) return null;
  const inicio = rango[1] ? Number(rango[1]) : Math.max(0, total - Number(rango[2]));
  const fin = rango[1] && rango[2] ? Math.min(Number(rango[2]), total - 1) : total - 1;
  return inicio <= fin && inicio < total ? { start: inicio, end: fin } : null;
}

async function abrirMedio(directorio, miniatura) {
  const candidatos = miniatura ? ['miniatura.webp'] : ['medio.webp', 'medio.mp4'];
  for (const nombre of candidatos) {
    try {
      const archivo = await open(join(directorio, nombre), 'r');
      return { archivo, tipo: nombre.endsWith('.mp4') ? 'video/mp4' : 'image/webp' };
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }
  throw new ErrorHTTP(404, 'historia_no_disponible');
}

async function servirMedio(req, res, directorio, miniatura) {
  const { archivo, tipo } = await abrirMedio(directorio, miniatura);
  try {
    const { size } = await archivo.stat();
    res.setHeader('Accept-Ranges', 'bytes');
    let rango;
    if (req.headers.range !== undefined && req.headers['if-range'] === undefined) {
      rango = rangoBytes(req.headers.range, size);
      if (!rango) {
        res.setHeader('Content-Range', `bytes */${size}`);
        throw new ErrorHTTP(416, 'rango_no_disponible');
      }
      res.setHeader('Content-Range', `bytes ${rango.start}-${rango.end}/${size}`);
    }
    res.writeHead(rango ? 206 : 200, {
      'Content-Type': tipo,
      'Content-Length': rango ? rango.end - rango.start + 1 : size,
    });
    await pipeline(archivo.createReadStream(rango), res);
  } finally {
    await archivo.close();
  }
}

async function recibir(req, ruta) {
  const archivo = await open(ruta, 'wx', 0o600);
  let bytes = 0;
  try {
    for await (const parte of req.iterator({ destroyOnReturn: false })) {
      bytes += parte.length;
      if (bytes > maxBytes) throw new ErrorHTTP(413, 'carga_supera_150_mib');
      await archivo.writeFile(parte);
    }
    if (!bytes) throw new ErrorHTTP(400, 'carga_vacia');
  } finally {
    await archivo.close();
  }
}

async function sincronizar(ruta) {
  // Linux permite fsync de directorios; las pruebas también corren en Windows.
  if (process.platform !== 'linux') return;
  const archivo = await open(ruta, 'r');
  try {
    await archivo.sync();
  } finally {
    await archivo.close();
  }
}

export async function crearServicio({ url, clavePublica, claveServicio, raiz }) {
  raiz = resolve(raiz);
  await mkdir(raiz, { recursive: true, mode: 0o700 });
  const base = new URL(url).origin;
  const cargas = new Set();
  const cola = [];
  const maxCargas = 4;
  let compresiones = 0;
  let limpiando = false;

  async function supabase(ruta, { token, servicio, cuerpo, errorAuth, contar }) {
    const headers = {
      apikey: servicio ? claveServicio : clavePublica,
    };
    // La clave secreta moderna no es un JWT. Solo las solicitudes de usuario llevan Bearer.
    if (!servicio) headers.Authorization = `Bearer ${token}`;
    if (cuerpo !== undefined) headers['Content-Type'] = 'application/json';
    if (contar) headers.Prefer = 'count=exact';
    try {
      const respuesta = await fetch(`${base}${ruta}`, {
        method: cuerpo === undefined ? 'GET' : 'POST',
        headers, body: JSON.stringify(cuerpo), redirect: 'error',
        signal: AbortSignal.timeout(10_000),
      });
      if (!respuesta.ok) {
        await respuesta.body?.cancel();
        if (!servicio && ([401, 403].includes(respuesta.status) || (errorAuth && respuesta.status === 400))) {
          throw new ErrorHTTP(errorAuth ? 401 : respuesta.status, 'sesion_no_autorizada');
        }
        throw new ErrorHTTP(502, 'supabase_no_disponible');
      }
      const texto = await respuesta.text();
      const datos = texto ? JSON.parse(texto) : undefined;
      if (contar) {
        const total = /\/(\d+)$/.exec(respuesta.headers.get('content-range') ?? '')?.[1];
        if (!Array.isArray(datos) || datos.length !== Number(total)) {
          throw new ErrorHTTP(502, 'respuesta_supabase_incompleta');
        }
      }
      return datos;
    } catch (error) {
      if (error instanceof ErrorHTTP) throw error;
      throw new ErrorHTTP(502, 'supabase_no_disponible');
    }
  }

  function rpc(nombre, cuerpo, token) {
    return supabase(`/rest/v1/rpc/${nombre}`, { cuerpo, token, servicio: token === undefined });
  }

  async function comprimirEnCola(directorio, tipo) {
    if (compresiones < 2) compresiones++;
    else await new Promise((continuar) => cola.push(continuar));
    try {
      return await comprimir(directorio, tipo);
    } finally {
      const siguiente = cola.shift();
      if (siguiente) siguiente();
      else compresiones--;
    }
  }

  async function publicar(req, res, token, esperaContinue) {
    const tipo = req.headers['content-type']?.split(';', 1)[0].trim().toLowerCase();
    if (!tipoAdmitido(tipo) || (req.headers['content-encoding'] && req.headers['content-encoding'] !== 'identity')) {
      throw new ErrorHTTP(415, 'tipo_no_admitido');
    }
    if (Number(req.headers['content-length']) > maxBytes) throw new ErrorHTTP(413, 'carga_supera_150_mib');
    if (cargas.size >= maxCargas) throw new ErrorHTTP(503, 'cola_llena');
    const id = randomUUID();
    const temporal = join(raiz, `.carga-${id}`);
    cargas.add(id);
    let temporalCreado = false;
    try {
      const usuario = await supabase('/auth/v1/user', { token, errorAuth: true });
      if (typeof usuario?.id !== 'string' || !idValido.test(usuario.id)) {
        throw new ErrorHTTP(502, 'respuesta_supabase_invalida');
      }
      await rpc('historias_ocultos', {}, token);
      if (req.destroyed) return;
      if (esperaContinue) res.writeContinue();
      await mkdir(temporal, { mode: 0o700 });
      temporalCreado = true;
      await recibir(req, join(temporal, 'entrada'));
      const medio = await comprimirEnCola(temporal, tipo);
      await unlink(join(temporal, 'entrada'));
      await sincronizar(join(temporal, medio === 'foto' ? 'medio.webp' : 'medio.mp4'));
      await sincronizar(join(temporal, 'miniatura.webp'));
      await sincronizar(temporal);
      await rename(temporal, join(raiz, id));
      temporalCreado = false;
      await sincronizar(raiz);
      // Un timeout puede ocurrir después del commit: el recolector decide
      // qué archivos definitivos están huérfanos consultando la tabla.
      const publicada = await rpc('historias_publicar', { historia: id, medio, propietario: usuario.id });
      if (publicada !== id) throw new ErrorHTTP(502, 'respuesta_supabase_invalida');
      json(res, 201, { id });
    } finally {
      try {
        if (temporalCreado) await rm(temporal, { recursive: true, force: true });
      } finally {
        cargas.delete(id);
      }
    }
  }

  async function atender(req, res, esperaContinue = false) {
    res.setHeader('Cache-Control', 'private, no-store, max-age=0');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    try {
      const ruta = req.url.split('?', 1)[0];
      const historia = rutaHistoria.exec(ruta);
      const metodos = ruta === '/historias' ? 'POST' : historia?.[2] ? 'GET' : 'GET, DELETE';
      if (ruta !== '/historias' && !historia) throw new ErrorHTTP(404, 'ruta_no_disponible');
      if (!metodos.split(', ').includes(req.method)) {
        res.setHeader('Allow', metodos);
        throw new ErrorHTTP(405, 'metodo_no_admitido');
      }
      const token = credencial(req);
      if (ruta === '/historias') {
        await publicar(req, res, token, esperaContinue);
        return;
      }
      const id = historia[1].toLowerCase();
      const directorio = join(raiz, id);
      if (req.method === 'GET') {
        if (!valorBooleano(await rpc('historias_permitida', { historia: id }, token))) {
          throw new ErrorHTTP(404, 'historia_no_disponible');
        }
        await servirMedio(req, res, directorio, Boolean(historia[2]));
        return;
      }
      if (!valorBooleano(await rpc('historias_borrar', { historia: id }, token))) {
        throw new ErrorHTTP(404, 'historia_no_disponible');
      }
      try {
        await rm(directorio, { recursive: true, force: true });
      } catch (error) {
        console.error('No se pudo eliminar el directorio de una historia:', error.code);
      }
      res.writeHead(204).end();
    } catch (error) {
      if (res.destroyed) return;
      if (res.headersSent) {
        res.destroy();
        return;
      }
      if (!req.complete) res.setHeader('Connection', 'close');
      if (error instanceof ErrorHTTP) {
        if (error.estado === 401) res.setHeader('WWW-Authenticate', 'Bearer');
        if (error.estado === 503) res.setHeader('Retry-After', '10');
        json(res, error.estado, { error: error.message });
      } else if (error instanceof MedioInvalido) {
        json(res, 422, { error: error.message });
      } else {
        console.error('Error interno de historias:', error.code ?? error.name);
        json(res, 500, { error: 'error_interno' });
      }
    }
  }

  async function limpiarHuerfanas(ahora = Date.now()) {
    if (limpiando) return;
    limpiando = true;
    try {
      const entradas = await readdir(raiz, { withFileTypes: true });
      const candidatas = [];
      for (const entrada of entradas) {
        const partes = directorioGestionado.exec(entrada.name);
        if (!partes || !entrada.isDirectory()) continue;
        const [, temporal, id] = partes;
        if (cargas.has(id)) continue;
        const ruta = join(raiz, entrada.name);
        const info = await stat(ruta).catch((error) => {
          if (error.code !== 'ENOENT') throw error;
        });
        if (!info || ahora - info.mtimeMs < hora) continue;
        if (temporal) await rm(ruta, { recursive: true, force: true });
        else candidatas.push(id);
      }
      for (let indice = 0; indice < candidatas.length; indice += 50) {
        const lote = candidatas.slice(indice, indice + 50);
        const filas = await supabase(`/rest/v1/historias?select=id&id=in.(${lote.join(',')})`, { servicio: true, contar: true });
        if (filas.some((fila) => !lote.includes(fila?.id))) {
          throw new ErrorHTTP(502, 'respuesta_supabase_invalida');
        }
        // La vigencia afecta a la lectura; la existencia de la fila protege el archivo.
        const existentes = new Set(filas.map((fila) => fila.id));
        for (const id of lote) {
          if (!existentes.has(id)) await rm(join(raiz, id), { recursive: true, force: true });
        }
      }
    } finally {
      limpiando = false;
    }
  }

  const servidor = createServer({ requestTimeout: 180_000, headersTimeout: 10_000, connectionsCheckingInterval: 5_000 },
    (req, res) => void atender(req, res));
  servidor.on('checkContinue', (req, res) => void atender(req, res, true));
  return { servidor, limpiarHuerfanas };
}

if (import.meta.main) {
  const url = process.env.SUPABASE_URL;
  const clavePublica = process.env.SUPABASE_ANON_KEY;
  const claveServicio = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const raiz = process.env.HISTORIAS_DIR;
  const puerto = Number(process.env.PORT ?? '8060');
  if (!url || !clavePublica || !claveServicio || !raiz) {
    throw new Error('Falta configurar SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY o HISTORIAS_DIR');
  }
  if (new URL(url).protocol !== 'https:') throw new Error('SUPABASE_URL debe usar HTTPS');
  const { servidor, limpiarHuerfanas } = await crearServicio({ url, clavePublica, claveServicio, raiz });
  function limpiar() {
    void limpiarHuerfanas().catch((error) => console.error('No se pudo limpiar historias:', error.code ?? error.message));
  }
  servidor.listen(puerto, '127.0.0.1', () => {
    console.log(`Historias escucha en 127.0.0.1:${servidor.address().port}`);
    limpiar();
    setInterval(limpiar, hora).unref();
  });
}
