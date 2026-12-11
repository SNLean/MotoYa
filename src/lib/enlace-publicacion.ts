export function enlacePublicacion(id: string) {
  return `motoya://publicacion/${id}`;
}

export function publicacionEnMensaje(texto: string) {
  return /^motoya:\/\/publicacion\/([A-Za-z0-9_-]+)$/.exec(texto)?.[1];
}
