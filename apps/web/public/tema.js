// Pone el tema antes de pintar, para que no parpadee. El claro es el principal:
// sólo queda oscuro si se eligió así. El resto está en src/lib/tema.ts.
if (localStorage.getItem('dobleuno-tema') !== 'oscuro') {
  document.documentElement.dataset.tema = 'claro';
  document.querySelector('meta[name="theme-color"]').content = '#e4e2d5';
}
