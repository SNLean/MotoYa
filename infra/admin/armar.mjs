import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { join } from 'node:path';

const produccion = process.argv.includes('--produccion');
const proyecto = produccion ? 'scjyqfnercafrgpzcsom' : 'dymrcirmlvkwwowwixls';
const url = `https://${proyecto}.supabase.co`;
const clave = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
if (process.env.EXPO_PUBLIC_SUPABASE_URL !== url || !/^sb_publishable_[\w-]+$/.test(clave ?? '')) {
  throw new Error('Revisá el entorno y la clave publicable de Supabase.');
}
const pruebaWeb = !produccion && process.argv.includes('--prueba-web');
const origen = produccion || pruebaWeb ? 'https://admin.motosargentina.com' : 'http://127.0.0.1:4175';
const destino = join(import.meta.dirname, 'dist', produccion ? 'produccion' : pruebaWeb ? 'prueba-web' : 'desarrollo');
mkdirSync(destino, { recursive: true });
const archivos = [
  'index.html', 'admin.css', 'anunciantes.css', 'anunciantes.js', 'admin.js', 'banco.js', 'estadisticas.js',
  'estadisticas.css', 'analisis.js', 'experimentos.js', 'solicitar.html', 'solicitar.js', 'solicitar.css',
];
for (const archivo of archivos)
  copyFileSync(join(import.meta.dirname, archivo), join(destino, archivo));
copyFileSync(
  'node_modules/@supabase/supabase-js/dist/umd/supabase.js',
  join(destino, 'supabase.js'),
);
for (const archivo of [
  'Archivo-Regular.ttf',
  'Archivo-SemiBold.ttf',
  'ArchivoSemiExpanded-Black.ttf',
  'OFL.txt',
]) {
  copyFileSync(join('sitio/fuentes', archivo), join(destino, archivo));
}
copyFileSync('sitio/favicon.svg', join(destino, 'favicon.svg'));
writeFileSync(
  join(destino, 'config.js'),
  `const entorno = ${JSON.stringify({ url, clave, origen, produccion })};\n`,
);
console.log(`Panel preparado para ${origen}`);
if (!produccion && !pruebaWeb && process.argv.includes('--servir')) {
  const tipos = {
    html: 'text/html',
    js: 'text/javascript',
    css: 'text/css',
    ttf: 'font/ttf',
    svg: 'image/svg+xml',
  };
  createServer((req, res) => {
    const ruta = req.url.split('?')[0];
    const archivo = ruta === '/' ? 'index.html' : ruta.slice(1);
    const tipo = tipos[archivo.split('.').at(-1)];
    if (
      req.headers.host !== '127.0.0.1:4175' ||
      !/^[\w-]+\.(html|js|css|ttf|svg)$/.test(archivo) ||
      !tipo
    ) {
      return res.writeHead(404).end();
    }
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader(
      'Content-Security-Policy',
      `default-src 'self'; img-src 'self' blob: ${url}; media-src 'self' blob: ${url}; connect-src ${url}; frame-ancestors 'none'; form-action 'none'; base-uri 'none'; object-src 'none'`,
    );
    try {
      const datos = readFileSync(join(destino, archivo));
      res.writeHead(200, { 'Content-Type': `${tipo}; charset=utf-8` }).end(datos);
    } catch {
      res.writeHead(404).end();
    }
  }).listen(4175, '127.0.0.1');
}
