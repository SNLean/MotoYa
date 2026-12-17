import { execFile } from 'node:child_process';
import { join } from 'node:path';
import { promisify } from 'node:util';

const ejecutar = promisify(execFile);
const demuxers = {
  'image/jpeg': 'jpeg_pipe',
  'image/png': 'png_pipe',
  'image/webp': 'webp_pipe',
  'video/mp4': 'mov',
  'video/quicktime': 'mov',
  'video/webm': 'matroska,webm',
};
const duracionMaximaUs = 60_000_000;

export function tipoAdmitido(tipo) {
  return Object.hasOwn(demuxers, tipo);
}

export class MedioInvalido extends Error {}

async function ejecutarMedio(programa, argumentos, timeout, maxBuffer = 256 * 1024) {
  try {
    const { stdout } = await ejecutar(programa, argumentos, {
      timeout, killSignal: 'SIGKILL', maxBuffer, windowsHide: true,
      // Los procesos de medios no necesitan las credenciales del servidor.
      env: { PATH: process.env.PATH },
    });
    return stdout;
  } catch (error) {
    if (typeof error.code === 'number' || error.killed || error.code === 'ERR_CHILD_PROCESS_STDIO_MAXBUFFER') {
      throw new MedioInvalido('medio_invalido');
    }
    throw error;
  }
}

function entrada(archivo, formatos) {
  return ['-protocol_whitelist', 'file', '-format_whitelist', formatos, '-i', archivo];
}

function ffprobe(archivo, formatos, argumentos, maxBuffer) {
  return ejecutarMedio('ffprobe', [
    '-v', 'error', '-max_alloc', '100663296', ...entrada(archivo, formatos), ...argumentos,
  ], 30_000, maxBuffer);
}

async function inspeccionar(archivo, formatos) {
  const resultado = await ffprobe(archivo, formatos, [
    '-show_entries', 'format=duration,start_time:stream=index,codec_type,codec_name:stream_disposition=attached_pic',
    '-of', 'json',
  ]);
  return JSON.parse(resultado);
}

function microsegundos(valor) {
  return valor ? Math.round(Number(valor) * 1_000_000) : NaN;
}

async function validarDuracion(archivo, formatos, formato, video, audio) {
  const duracion = microsegundos(formato?.duration);
  if (duracion > duracionMaximaUs) throw new MedioInvalido('video_supera_60_segundos');
  // Algunos WebM válidos no tienen duración declarada. Los paquetes también
  // detectan cronologías largas en contenedores que declaran una duración menor.
  const inicio = microsegundos(formato?.start_time ?? '0');
  const paquetes = await ffprobe(archivo, formatos, [
    '-show_packets', '-show_entries', 'packet=stream_index,pts_time,dts_time,duration_time',
    '-of', 'compact=p=0',
  ], 8 * 1024 * 1024);
  let ultimoVideo = -Infinity;
  for (const linea of paquetes.split('\n')) {
    const datos = Object.fromEntries(linea.split('|').filter((campo) => campo.includes('='))
      .map((campo) => campo.split('=', 2)));
    const pista = Number(datos.stream_index);
    if (pista !== video && pista !== audio) continue;
    const pts = microsegundos(datos.pts_time === 'N/A' ? datos.dts_time : datos.pts_time);
    const longitud = microsegundos(datos.duration_time);
    const fin = pts - inicio + (Number.isFinite(longitud) ? longitud : 0);
    if (!Number.isFinite(fin)) throw new MedioInvalido('medio_invalido');
    if (fin > duracionMaximaUs) throw new MedioInvalido('video_supera_60_segundos');
    if (pista === video) ultimoVideo = Math.max(ultimoVideo, fin);
  }
  if (!(ultimoVideo > 0)) throw new MedioInvalido('medio_invalido');
}

// Acota el rectángulo respetando el aspecto de visualización y produce píxeles
// cuadrados. El video necesita dimensiones pares para yuv420p.
function escala(ancho, alto, divisor = 1) {
  return `scale=w='max(${divisor},trunc(oh*dar/${divisor})*${divisor})':h='max(${divisor},trunc(min(ih,min(${alto},(${ancho})/dar))/${divisor})*${divisor})',setsar=1`;
}

function ffmpeg(archivo, formatos, argumentos) {
  return ejecutarMedio('ffmpeg', [
    '-nostdin', '-hide_banner', '-loglevel', 'error', '-xerror',
    '-max_alloc', '100663296', '-filter_threads', '1',
    '-threads', '2', '-max_pixels', '36000000', ...entrada(archivo, formatos),
    '-map_metadata', '-1', '-map_metadata:s', '-1', '-map_chapters', '-1',
    ...argumentos,
  ], 180_000);
}

function webp(archivo, formatos, pista, salida, tope, calidad) {
  return ffmpeg(archivo, formatos, [
    '-map', `0:${pista}`, '-vf', escala(tope, tope), '-frames:v', '1',
    '-c:v', 'libwebp', '-pix_fmt', 'yuva420p', '-quality', calidad, '-f', 'webp', salida,
  ]);
}

export async function comprimir(directorio, tipo) {
  const archivo = join(directorio, 'entrada');
  const formatos = demuxers[tipo];
  const { streams = [], format } = await inspeccionar(archivo, formatos);
  const video = streams.find((pista) => pista.codec_type === 'video' && !pista.disposition?.attached_pic);
  if (!video) throw new MedioInvalido('medio_invalido');
  const miniatura = join(directorio, 'miniatura.webp');

  if (tipo.startsWith('image/')) {
    const foto = join(directorio, 'medio.webp');
    await webp(archivo, formatos, video.index, foto, 1600, '84');
    await webp(foto, 'webp_pipe', 0, miniatura, 360, '78');
    return 'foto';
  }

  const audio = streams.find((pista) => pista.codec_type === 'audio');
  await validarDuracion(archivo, formatos, format, video.index, audio?.index);
  const salida = join(directorio, 'medio.mp4');
  await ffmpeg(archivo, formatos, [
    '-map', `0:${video.index}`, ...(audio ? ['-map', `0:${audio.index}`] : []),
    '-vf', `${escala('if(gte(dar,1),1280,720)', 'if(gte(dar,1),720,1280)', 2)},fps=30:eof_action=pass`,
    '-t', '60', '-c:v', 'libx264', '-threads:v', '2', '-preset', 'veryfast', '-crf', '23',
    '-maxrate', '4M', '-bufsize', '8M', '-pix_fmt', 'yuv420p',
    '-c:a', 'aac', '-b:a', '128k', '-ac', '2', '-ar', '48000',
    '-movflags', '+faststart', '-f', 'mp4', salida,
  ]);
  const comprimido = await inspeccionar(salida, 'mov');
  const duracion = microsegundos(comprimido.format?.duration);
  if (!(duracion > 0 && duracion <= duracionMaximaUs)) throw new MedioInvalido('medio_invalido');
  await webp(salida, 'mov', 0, miniatura, 360, '78');
  return 'video';
}
