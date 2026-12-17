import type { Map as Mapa } from 'maplibre-gl';
import { Colors } from '@/constants/theme';
import { SURTIDOR } from '@/lib/estilo-del-mapa';

// MapLibre pide el ícono cuando encuentra la primera estación, incluso al recargar el estilo.
export function registrarSurtidor(mapa: Mapa) {
  mapa.on('styleimagemissing', ({ id }) => {
    if (id !== SURTIDOR || mapa.hasImage(id)) return;
    const lienzo = document.createElement('canvas');
    lienzo.width = lienzo.height = 56;
    const ctx = lienzo.getContext('2d');
    if (!ctx) return;
    ctx.scale(2, 2);
    ctx.beginPath();
    ctx.arc(14, 14, 13, 0, Math.PI * 2);
    ctx.fillStyle = Colors.light.primary;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#fff';
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.fill(new Path2D('M7 21v-2h1V8q0-2 2-2h5q2 0 2 2v11h1v2z M10 8h5v5h-5z'), 'evenodd');
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    ctx.stroke(new Path2D('M16 14h1q2 0 2 2v1a1.3 1.3 0 0 0 2.6 0v-6L19 8.4'));
    mapa.addImage(id, ctx.getImageData(0, 0, 56, 56), { pixelRatio: 2 });
  });
}
