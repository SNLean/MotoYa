const menu = document.querySelector('.menu');
menu.hidden = false;
menu.addEventListener('click', () => {
  menu.setAttribute('aria-expanded', String(menu.getAttribute('aria-expanded') !== 'true'));
});
document.querySelector('#menu').addEventListener('click', () => {
  menu.setAttribute('aria-expanded', 'false');
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    menu.setAttribute('aria-expanded', 'false');
    menu.focus();
  }
});

const galeria = document.querySelector('.galeria');
if (galeria) {
  const imagen = document.querySelector('.portada .fondo');
  const fotos = [imagen.src, '/fotos/atardecer.jpg', '/fotos/sierras.jpg'];
  let actual = 0;
  galeria.hidden = false;
  galeria.querySelectorAll('button').forEach((boton, i) => {
    boton.addEventListener('click', () => {
      actual = (actual + (i ? 1 : -1) + fotos.length) % fotos.length;
      imagen.src = fotos[actual];
      document.querySelector('#foto-actual').textContent = `0${actual + 1}`;
    });
  });
}

const modos = document.querySelectorAll('.modos details');
const pantallas = document.querySelectorAll('.pantalla');
const pestanas = document.querySelectorAll('.pestanas b');
modos.forEach((modo, indice) => {
  modo.addEventListener('toggle', () => {
    if (!modo.open) return;
    pantallas.forEach((pantalla, i) => {
      pantalla.hidden = i !== indice;
      pestanas[i].classList.toggle('activa', i === indice);
    });
  });
});
