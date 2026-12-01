import './styles.css';
import { initApp, startAuthSync } from './app.js';

if (typeof window !== 'undefined') {
  window.__PLAYDECK_GET_FIREBASE__ = () => import('./firebase.js');
  window.dispatchEvent(new CustomEvent('playdeck:firebase-ready'));
}

function boot() {
  try {
    if (window.__PLAYDECK_UI_BOOTED__) {
      if (typeof window.__PLAYDECK_START_AUTH__ === 'function') {
        window.__PLAYDECK_START_AUTH__();
      } else {
        startAuthSync();
      }
      return;
    }
    initApp();
  } catch (err) {
    console.error('PlayDeck boot error:', err);
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
