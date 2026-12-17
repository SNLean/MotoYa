import assert from 'node:assert/strict';
import { execFile, spawn } from 'node:child_process';
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { createReadStream, createWriteStream } from 'node:fs';
import { homedir } from 'node:os';
import { link, lstat, mkdir, mkdtemp, open, readFile, readdir, rename, rm, rmdir, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Writable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { promisify } from 'node:util';
import { createGunzip, createGzip } from 'node:zlib';

const raiz = 'E:\\MotoYa\\Backups';
const formato = /^\d{2}-\d{2}-\d{4}-\d{2}-\d{2}-\d{2}$/;
const indice = 'indice';
const fijos = ['base.dump', 'historias.tar', 'servidor.tar', 'recuperacion.json'];
const dia = 86400000;

export function fecha(instante) {
  const partes = new Intl.DateTimeFormat('es-AR', {
    timeZone: 'America/Argentina/Buenos_Aires', hourCycle: 'h23',
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  });
  const p = Object.fromEntries(partes.formatToParts(instante).map(x => [x.type, x.value]));
  return [p.day, p.month, p.year, p.hour, p.minute, p.second].join('-');
}

// Cada archivo: IV de 12 bytes, gzip cifrado, tag de 16 bytes.
// La fecha y el nombre son datos autenticados: no se pueden intercambiar piezas.
async function guardar(dir, sello, clave, nombre, origen) {
  const ruta = join(dir, nombre + '.gcm');
  const iv = randomBytes(12);
  const aes = createCipheriv('aes-256-gcm', clave, iv);
  aes.setAAD(Buffer.from(`MotoYa/1/${sello}/${nombre}`));
  const hash = createHash('sha256');
  let bytes = 0;
  await writeFile(ruta, iv, { flag: 'wx' });
  await pipeline(origen, async function* (entrada) {
    for await (const parte of entrada) {
      hash.update(parte);
      bytes += parte.length;
      yield parte;
    }
  }, createGzip(), aes, createWriteStream(ruta, { flags: 'a' }));
  await writeFile(ruta, aes.getAuthTag(), { flag: 'a', flush: true });
  return { nombre, bytes, sha256: hash.digest('hex') };
}

async function leer(dir, sello, clave, nombre, destino, cifrado, salidaPrivada) {
  const ruta = join(dir, nombre + '.gcm');
  const info = await lstat(ruta);
  assert(info.isFile() && info.size > 28);
  const archivo = await open(ruta);
  const iv = Buffer.alloc(12), tag = Buffer.alloc(16);
  try {
    assert.equal((await archivo.read(iv, 0, 12, 0)).bytesRead, 12);
    assert.equal((await archivo.read(tag, 0, 16, info.size - 16)).bytesRead, 16);
  } finally {
    await archivo.close();
  }
  const aes = createDecipheriv('aes-256-gcm', clave, iv);
  // El índice autenticado vincula la posición actual con el cifrado original.
  aes.setAAD(Buffer.from(`MotoYa/1/${cifrado?.sello ?? sello}/${cifrado?.nombre ?? nombre}`));
  aes.setAuthTag(tag);
  const hash = createHash('sha256');
  let bytes = 0;
  const trozos = [];
  const salida = salidaPrivada ?? (destino ? createWriteStream(join(destino, nombre), { flags: 'wx' })
    : new Writable({ write(parte, _, fin) {
      if (nombre === indice) trozos.push(parte);
      fin();
    } }));
  await pipeline(createReadStream(ruta, { start: 12, end: info.size - 17 }), aes,
    createGunzip(), async function* (entrada) {
      for await (const parte of entrada) {
        bytes += parte.length;
        hash.update(parte);
        yield parte;
      }
    }, salida);
  if (nombre === indice) return JSON.parse(Buffer.concat(trozos).toString());
  return { bytes, sha256: hash.digest('hex') };
}

async function manifiesto(dir, sello, clave) {
  assert(formato.test(sello) && (await lstat(dir)).isDirectory());
  const m = await leer(dir, sello, clave, indice);
  assert([1, 2].includes(m.version) && fecha(m.inicio) === sello && m.archivos.length >= fijos.length);
  const esperados = ['indice.gcm'];
  for (const [i, a] of m.archivos.entries()) {
    assert.equal(a.nombre, fijos[i] ?? `objeto-${i - fijos.length}`);
    if (a.cifrado) {
      assert(m.version === 2 && a.objeto && i >= fijos.length);
      assert(formato.test(a.cifrado.sello) && /^objeto-\d+$/.test(a.cifrado.nombre));
    }
    esperados.push(a.nombre + '.gcm');
  }
  assert.deepEqual((await readdir(dir)).sort(), esperados.sort());
  return m;
}

async function verificar(dir, sello, clave, destino) {
  const m = await manifiesto(dir, sello, clave);
  for (const a of m.archivos) {
    const r = await leer(dir, sello, clave, a.nombre, destino, a.cifrado);
    assert(r.bytes === a.bytes && r.sha256 === a.sha256);
  }
  return m;
}

export async function cuarentena(base, sello, clave, destino) {
  assert(formato.test(sello));
  const dir = join(base, sello);
  await verificar(dir, sello, clave);
  await mkdir(destino);
  try {
    const m = await verificar(dir, sello, clave, destino);
    await writeFile(join(destino, 'inventario.json'), JSON.stringify(m), { flag: 'wx' });
  } catch (error) {
    await rm(destino, { recursive: true });
    throw error;
  }
}

async function purgar(base, clave, ahora) {
  const errores = [];
  for (const sello of await readdir(base)) {
    if (!formato.test(sello)) continue;
    const dir = join(base, sello);
    try {
      const m = await manifiesto(dir, sello, clave);
      if (ahora - m.inicio < 30 * dia) continue;
      // Sin borrado recursivo de carpetas preexistentes.
      for (const a of m.archivos) await unlink(join(dir, a.nombre + '.gcm'));
      await unlink(join(dir, 'indice.gcm'));
      await rmdir(dir);
    } catch (error) {
      errores.push(error);
    }
  }
  if (errores.length) throw new AggregateError(errores);
}

function identidad(o) {
  return JSON.stringify([o.proyecto, o.bucket, o.ruta, o.version, o.bytes, o.owner, o.tipo]);
}

async function ultimoInventario(base, clave) {
  let ultimo;
  for (const sello of await readdir(base)) {
    if (!formato.test(sello)) continue;
    try {
      const m = await manifiesto(join(base, sello), sello, clave);
      if (!ultimo || m.inicio > ultimo.inicio) ultimo = { ...m, sello };
    } catch {
      // Nunca reutilizar un índice inválido. La purga lo conserva y reporta el fallo.
    }
  }
  const objetos = new Map();
  for (const a of ultimo?.archivos ?? []) {
    if (a.objeto?.proyecto && a.objeto.version) {
      objetos.set(identidad(a.objeto), { ...a, sello: ultimo.sello });
    }
  }
  return objetos;
}

async function reutilizar(base, temporal, clave, nombre, previo) {
  const dir = join(base, previo.sello);
  const ruta = join(dir, previo.nombre + '.gcm');
  try {
    const info = await lstat(ruta);
    if (!info.isFile() || info.nlink >= 1000) return null;
    const r = await leer(dir, previo.sello, clave, previo.nombre, undefined, previo.cifrado);
    if (r.bytes !== previo.bytes || r.sha256 !== previo.sha256) return null;
    await link(ruta, join(temporal, nombre + '.gcm'));
    const cifrado = previo.cifrado ?? { sello: previo.sello, nombre: previo.nombre };
    return { nombre, ...r, cifrado };
  } catch (error) {
    // Volver a descargar si la pieza está dañada o desapareció. Nunca sobrescribir.
    if (error.code === 'EEXIST') throw error;
    return null;
  }
}

export async function copiar(base, clave, fuentes, inicio = Date.now()) {
  const sello = fecha(inicio);
  const temporal = join(base, `.parcial-${sello}`);
  await mkdir(temporal);
  try {
    const archivos = [];
    const anteriores = await ultimoInventario(base, clave);
    for await (const { origen, objeto, descargar } of fuentes) {
      const i = archivos.length;
      const nombre = fijos[i] ?? `objeto-${i - fijos.length}`;
      const previo = objeto?.version && anteriores.get(identidad(objeto));
      const enlace = previo && await reutilizar(base, temporal, clave, nombre, previo);
      const a = enlace || await guardar(temporal, sello, clave, nombre, descargar ? await descargar() : origen);
      if (i < fijos.length) assert(!objeto && a.bytes > 0);
      else {
        assert(objeto && a.bytes === objeto.bytes);
        a.objeto = objeto;
      }
      archivos.push(a);
    }
    const m = { version: 2, inicio, archivos };
    await guardar(temporal, sello, clave, indice, [Buffer.from(JSON.stringify(m))]);
    await verificar(temporal, sello, clave);
    await rename(temporal, join(base, sello));
  } catch (error) {
    await rm(temporal, { recursive: true, force: true });
    throw error;
  }
  await purgar(base, clave, inicio);
  return sello;
}

async function* comando(exe, args, env) {
  const hijo = spawn(exe, args, { env, windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] });
  // OpenSSH 8.1 de Windows corta el intercambio de claves con ConnectTimeout.
  const espera = exe === 'ssh.exe' ? setTimeout(() => hijo.kill(), 30000) : undefined;
  const fin = new Promise(resolve => {
    hijo.once('error', () => resolve(false));
    hijo.once('close', codigo => resolve(codigo === 0));
  });
  try {
    for await (const bloque of hijo.stdout) {
      clearTimeout(espera);
      yield bloque;
    }
    assert(await fin);
  } finally {
    clearTimeout(espera);
    if (hijo.exitCode === null) hijo.kill();
  }
}

// Una consulta sin el límite de filas de PostgREST. RLS debe fallar antes que filtrar.
const sql = `select coalesce(json_agg(json_build_object(
  'bucket',bucket_id,'ruta',name,'bytes',(metadata->>'size')::bigint,
  'version',version,'tipo',metadata->>'mimetype','owner',owner_id
) order by bucket_id,name),'[]') from storage.objects`;

function entornoPostgres(c) {
  assert(/^[a-z0-9]{20}$/.test(c.proyecto));
  // El pool de sesión admite IPv4 y conserva la conexión de pg_dump (no usar 6543).
  if (c.pooler !== undefined) assert(/^aws-\d+-[a-z0-9-]+\.pooler\.supabase\.com$/.test(c.pooler));
  const env = { ...process.env, PGHOST: c.pooler ?? `db.${c.proyecto}.supabase.co`, PGPORT: '5432',
    PGUSER: c.pooler ? `postgres.${c.proyecto}` : 'postgres', PGDATABASE: 'postgres', PGSSLMODE: 'verify-full',
    PGOPTIONS: '-c row_security=off', PGCLIENTENCODING: 'UTF8', PGCONNECT_TIMEOUT: '30' };
  delete env.PGSERVICE;
  delete env.PGHOSTADDR;
  delete env.PGPASSWORD;
  return env;
}

// Punto de retorno previo a instalar el registro de bajas. No es una copia diaria.
export async function basePrevia(c, sello, salida) {
  const env = entornoPostgres(c);
  const clave = await claveLocal();
  const base = join('E:\\MotoYa\\PreMigracion', c.proyecto);
  try {
    const fechaCopia = sello ?? fecha(Date.now());
    assert(formato.test(fechaCopia));
    const dir = join(base, fechaCopia);
    const contexto = `previa/${c.proyecto}/${fechaCopia}`;
    if (!sello) {
      assert(!salida);
      await mkdir(base, { recursive: true });
      const tmp = await mkdtemp(join(base, '.parcial-'));
      try {
        const dump = comando(join(c.pgBin, 'pg_dump.exe'), ['-w', '-Fc', '-Z0'], env);
        const datos = await guardar(tmp, contexto, clave, 'base.dump', dump);
        assert(datos.bytes > 0);
        await guardar(tmp, contexto, clave, indice, [Buffer.from(JSON.stringify(datos))]);
        assert.deepEqual(await leer(tmp, contexto, clave, indice), datos);
        const r = await leer(tmp, contexto, clave, 'base.dump');
        assert(r.sha256 === datos.sha256 && r.bytes === datos.bytes);
        await rename(tmp, dir);
        return { fecha: fechaCopia, bytes: r.bytes };
      } catch (error) {
        await rm(tmp, { recursive: true, force: true });
        throw error;
      }
    }
    const datos = await leer(dir, contexto, clave, indice);
    const r = await leer(dir, contexto, clave, 'base.dump');
    assert(r.sha256 === datos.sha256 && r.bytes === datos.bytes);
    if (salida) await leer(dir, contexto, clave, 'base.dump', null, null, salida);
    return { fecha: fechaCopia, bytes: r.bytes };
  } finally {
    clave.fill(0);
  }
}

export async function* fuentesReales(c, ejecutar = comando, http = fetch, consultar = promisify(execFile)) {
  assert(c.recuperacion);
  const env = entornoPostgres(c);
  const listar = async () => (await consultar(join(c.pgBin, 'psql.exe'),
    ['-XAtw', '-v', 'ON_ERROR_STOP=1', '-c', sql],
    { env, windowsHide: true, maxBuffer: 128 * 1024 * 1024 })).stdout;
  const antes = await listar();
  yield { origen: ejecutar(join(c.pgBin, 'pg_dump.exe'), ['-w', '-Fc', '-Z0'], env) };
  const ssh = orden => ejecutar('ssh.exe', ['-F', join(homedir(), '.ssh', 'motoya-respaldo.conf'),
    '-T', '-oBatchMode=yes', '-oStrictHostKeyChecking=yes',
    '-oServerAliveInterval=30', 'motoya-respaldo', orden], process.env);
  yield { origen: ssh('historias') };
  yield { origen: ssh('configuracion') };
  yield { origen: [Buffer.from(JSON.stringify({ proyecto: c.proyecto, recuperacion: c.recuperacion }))] };
  let serviceRole = c.serviceRole;
  for (const objeto of JSON.parse(antes)) {
    const partes = [objeto.bucket, ...objeto.ruta.split('/')];
    assert(partes.every(p => p && p !== '.' && p !== '..'));
    const ruta = partes.map(encodeURIComponent).join('/');
    yield {
      objeto: { ...objeto, proyecto: c.proyecto },
      async descargar() {
        serviceRole ??= await credencialStorage(c.proyecto);
        const respuesta = await http(`https://${c.proyecto}.supabase.co/storage/v1/object/authenticated/${ruta}`, {
          headers: { apikey: serviceRole, 'Accept-Encoding': 'identity' },
          redirect: 'error', signal: AbortSignal.timeout(900000),
        });
        assert(respuesta.status === 200 && respuesta.body);
        return respuesta.body;
      },
    };
  }
  assert.equal(await listar(), antes);
}

// Una sola instantánea de PostgreSQL: el historial y las cuentas activas deben concordar.
export const consultaBajas = `select json_build_object(
  'eventos', (select coalesce(json_agg(json_build_array(numero::text,huella,estado,
    extract(epoch from registrado)::text,extract(epoch from limite)::text) order by numero),'[]')
    from privado.registro_bajas),
  'activas', (select coalesce(json_agg(encode(sha256(convert_to(u.id::text,'UTF8')),'hex')),'[]')
    from auth.users u where u.deleted_at is null
    and not exists (select from privado.bajas b where b.persona_id=u.id)))`;

async function consultarBajas(c) {
  const { stdout } = await promisify(execFile)(join(c.pgBin, 'psql.exe'),
    ['-XAtw', '-v', 'ON_ERROR_STOP=1', '-c', consultaBajas],
    { env: entornoPostgres(c), windowsHide: true, maxBuffer: 128 * 1024 * 1024 });
  return JSON.parse(stdout);
}

// Una pérdida de la fuente, un historial truncado o una divergencia nunca autorizan restaurar.
export async function sincronizarBajas(base, clave, c, iniciar = false, consultar = consultarBajas) {
  assert(/^[a-z0-9]{20}$/.test(c.proyecto));
  const dir = join(base, c.proyecto);
  if (iniciar) await mkdir(dir, { recursive: true });
  assert((await lstat(dir)).isDirectory());
  const bloqueo = join(dir, 'en-curso');
  await mkdir(bloqueo);
  const contexto = `bajas-${c.proyecto}`;
  const archivo = join(dir, indice + '.gcm');
  try {
    const anterior = iniciar ? [] : await leer(dir, contexto, clave, indice);
    const { eventos, activas } = await consultar(c);
    assert(Array.isArray(eventos) && Array.isArray(activas));
    const porNumero = new Map();
    const estados = new Map();
    let numero = 0n;
    for (const evento of eventos) {
      const [id, huella, estado, hora, limite] = evento;
      assert(BigInt(id) > numero && /^[0-9a-f]{64}$/.test(huella));
      numero = BigInt(id);
      assert(['activa','pendiente','eliminada'].includes(estado) && Number.isFinite(Number(hora)));
      assert((estado === 'pendiente') === (limite !== null));
      assert(estados.get(huella) !== 'eliminada' || estado === 'eliminada');
      estados.set(huella, estado);
      porNumero.set(id, evento);
    }
    // Transacciones concurrentes pueden confirmar fuera del orden de la secuencia.
    for (const previo of anterior) assert.deepEqual(porNumero.get(previo[0]), previo);
    const permitidas = [...estados].filter(([, estado]) => estado === 'activa').map(([id]) => id);
    assert.deepEqual(permitidas.sort(), activas.sort());
    if (iniciar || eventos.length !== anterior.length) {
      const tmp = await mkdtemp(join(bloqueo, 'nuevo-'));
      await guardar(tmp, contexto, clave, indice, [Buffer.from(JSON.stringify(eventos))]);
      assert.deepEqual(await leer(tmp, contexto, clave, indice), eventos);
      const nuevo = join(tmp, indice + '.gcm');
      if (iniciar) await link(nuevo, archivo);
      else await rename(nuevo, archivo);
    }
    return permitidas;
  } finally {
    await rm(bloqueo, { recursive: true, force: true });
  }
}

export async function controlarClon(c, activas, puerto) {
  assert(activas.length && activas.every(h => /^[0-9a-f]{64}$/.test(h)));
  assert(/^\d{1,5}$/.test(puerto) && Number(puerto) > 0 && Number(puerto) <= 65535);
  const sql = await readFile(join(import.meta.dirname, 'control-bajas.sql'), 'utf8');
  const entrada = sql.replace('-- HUELLAS VIGENTES', () => activas.join('\n'));
  const env = { ...entornoPostgres(c), PGHOST: '127.0.0.1', PGPORT: puerto,
    PGDATABASE: 'clon_aislado', PGUSER: 'postgres', PGSSLMODE: 'disable' };
  const hijo = spawn(join(c.pgBin, 'psql.exe'), ['-Xw', '-f', '-'], {
    env, windowsHide: true, stdio: ['pipe', 'ignore', 'ignore'],
  });
  await new Promise((resolve, reject) => {
    hijo.once('error', reject);
    hijo.stdin.once('error', reject);
    hijo.once('close', code => code === 0 ? resolve() : reject(new Error('Clon sin conciliar')));
    hijo.stdin.end(entrada);
  });
}

async function claveLocal(proyecto) {
  const powershell = join(process.env.SystemRoot, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
  const { stdout } = await promisify(execFile)(powershell, [
    '-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass',
    '-File', join(import.meta.dirname, 'clave.ps1'), '-LeerParaNode',
    ...(proyecto ? ['-ProyectoStorage', proyecto] : []),
  ], { windowsHide: true, encoding: 'buffer' });
  if (!proyecto) assert.equal(stdout.length, 32);
  return stdout;
}

async function credencialStorage(proyecto) {
  const bytes = await claveLocal(proyecto);
  try {
    const token = bytes.toString('ascii');
    assert(/^sb_secret_[A-Za-z0-9_-]{20,}$/.test(token));
    return token;
  } finally {
    bytes.fill(0);
  }
}

if (import.meta.main) {
  const [, , accion, sello] = process.argv;
  let clave;
  try {
    clave = await claveLocal();
    assert((await lstat(raiz)).isDirectory());
    if (accion === 'verificar') {
      assert(formato.test(sello));
      await verificar(join(raiz, sello), sello, clave);
    } else {
      assert(['iniciar-bajas','bajas','controlar-clon','copiar','cuarentena'].includes(accion));
      const c = JSON.parse((await readFile('C:\\ProgramData\\MotoYa\\respaldo.json', 'utf8')).replace(/^\uFEFF/, ''));
      assert(!Object.hasOwn(c, 'clave') && !Object.hasOwn(c, 'serviceRole'));
      if (accion === 'iniciar-bajas') assert.equal((await readdir(raiz)).length, 0);
      const activas = await sincronizarBajas('E:\\MotoYa\\RegistroBajas', clave, c, accion === 'iniciar-bajas');
      if (accion === 'copiar') {
        console.log('Verificado:', await copiar(raiz, clave, fuentesReales(c)));
      } else if (accion === 'cuarentena') {
        assert(formato.test(sello));
        await cuarentena(raiz, sello, clave, join('E:\\MotoYa\\Cuarentena', sello));
      } else if (accion === 'controlar-clon') {
        await controlarClon(c, activas, sello);
      }
    }
    console.log('OK:', accion);
  } catch {
    console.error('Error de respaldo. Revisar fuentes, permisos, clave, espacio y carpetas parciales o vencidas.');
    process.exitCode = 1;
  } finally {
    clave?.fill(0);
  }
}
