import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { registerSW } from 'virtual:pwa-register';

import App from './App.js';
import { ProveedorDeIdioma } from './components/ProveedorDeIdioma.js';
// La preferencia de ambientación se aplica antes de dibujar.
import './lib/ambientacion.js';
import { MODO_LOCAL } from './local/modo.js';
import { prepararNativo } from './local/nativo.js';
import './styles/fuentes.js';
import './styles/tailwind.css';

// Service worker sólo en la web de producción: la app instalada ya tiene todo adentro.
if (import.meta.env.PROD && !MODO_LOCAL) {
  registerSW({ immediate: true });
}
prepararNativo();

const root = document.getElementById('root');
if (!root) throw new Error('Root element #root not found');

ReactDOM.createRoot(root).render(
  <React.StrictMode>
    <HelmetProvider>
      <BrowserRouter>
        <ProveedorDeIdioma>
          <App />
        </ProveedorDeIdioma>
      </BrowserRouter>
    </HelmetProvider>
  </React.StrictMode>,
);
