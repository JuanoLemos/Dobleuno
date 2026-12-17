import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { registerSW } from 'virtual:pwa-register';

import App from './App.js';
import { ProveedorDeIdioma } from './components/ProveedorDeIdioma.js';
import './styles/tailwind.css';

// Register service worker (solo en prod)
if (import.meta.env.PROD) {
  registerSW({ immediate: true });
}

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
