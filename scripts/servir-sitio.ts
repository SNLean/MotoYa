/**
 * Sirve la landing estática de `sitio/` en http://127.0.0.1:8090 para verla mientras se trabaja
 * (`npm run sitio`, desde la raíz del repo). Solo escucha en la propia PC y solo entrega archivos de adentro de `sitio/`.
 * No sirve para publicarla: es solo para verla en la PC (docs/landing.md).
 */
import { createReadStream, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve, sep } from 'node:path';

const RAIZ = resolve('sitio');
const PUERTO = Number(process.env.PORT ?? 8090);

const TIPOS: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ttf': 'font/ttf',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
};

/** La ruta del archivo pedido, o `null` si sale de `sitio/`. */
export function archivoPedido(raiz: string, url: string): string | null {
  const camino = decodeURIComponent(new URL(url, 'http://local').pathname);
  const relativo = normalize(extname(camino) && !camino.endsWith('/') ? camino : join(camino, 'index.html'));
  const archivo = join(raiz, relativo);
  return archivo === raiz || archivo.startsWith(raiz + sep) ? archivo : null;
}

function main() {
  createServer((pedido, respuesta) => {
    const archivo = archivoPedido(RAIZ, pedido.url ?? '/');
    let existe = false;
    try {
      existe = archivo !== null && statSync(archivo).isFile();
    } catch {
      existe = false;
    }
    if (!archivo || !existe) {
      respuesta.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      respuesta.end('No existe');
      return;
    }
    respuesta.writeHead(200, {
      'Content-Type': TIPOS[extname(archivo)] ?? 'application/octet-stream',
      'Cache-Control': 'no-store',
    });
    createReadStream(archivo).pipe(respuesta);
  }).listen(PUERTO, '127.0.0.1', () => {
    console.log(`Landing en http://127.0.0.1:${PUERTO}/`);
  });
}

if (process.argv[1]?.replace(/\\/g, '/').endsWith('scripts/servir-sitio.ts')) main();
