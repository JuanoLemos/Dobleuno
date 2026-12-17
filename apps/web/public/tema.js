// Pone el tema elegido antes de pintar, para que no parpadee en oscuro.
// El resto está en src/lib/tema.ts.
if (localStorage.getItem('dobleuno-tema') === 'claro') {
  document.documentElement.dataset.tema = 'claro';
  document.querySelector('meta[name="theme-color"]').content = '#f5ecd7';
}
