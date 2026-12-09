// Antes de pintar: marca que hay JavaScript, para que la portada espere su entrada y la sección de
// descarga su círculo. Si algo tarda, a los 0,7 s y a los 2,5 s todo se muestra igual.
// Está en un archivo y no dentro del HTML para que la política de seguridad prohíba el código incrustado.
document.documentElement.classList.add('m-enter', 'mo-js');
setTimeout(() => document.documentElement.classList.add('m-enter-done'), 700);
setTimeout(() => document.documentElement.classList.add('mo-safe'), 2500);
