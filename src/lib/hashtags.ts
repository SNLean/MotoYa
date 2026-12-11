/** Conserva el texto original; los segmentos impares son hashtags completos. */
export function separarHashtags(texto: string): string[] {
  const partes: string[] = [];
  let inicio = 0;
  for (const match of texto.matchAll(
    /(^|[^\p{L}\p{M}\p{N}_#])(#[\p{L}\p{N}_][\p{L}\p{M}\p{N}_]*)/gu,
  )) {
    const posicion = match.index + match[1].length;
    partes.push(texto.slice(inicio, posicion), match[2]);
    inicio = posicion + match[2].length;
  }
  return [...partes, texto.slice(inicio)];
}

export function tieneHashtag(texto: string, etiqueta: string): boolean {
  return separarHashtags(texto).some(
    (parte, i) =>
      i % 2 === 1 && parte.normalize().toLowerCase() === etiqueta.normalize().toLowerCase(),
  );
}
