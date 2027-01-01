import { Capacitor } from '@capacitor/core';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import './index.css';

// Inside native Android APK (Capacitor), assets are already bundled offline in dist/.
// Unregister any stale Workbox Service Worker from older builds to prevent WebView cache crashes.
if (Capacitor.isNativePlatform()) {
  try {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .getRegistrations()
        .then((regs) => {
          for (const reg of regs) {
            void reg.unregister().catch(() => {});
          }
        })
        .catch(() => {});
    }
    if ('caches' in window) {
      caches
        .keys()
        .then((keys) => {
          for (const k of keys) {
            if (k.startsWith('workbox-precache')) {
              void caches.delete(k).catch(() => {});
            }
          }
        })
        .catch(() => {});
    }
  } catch {
    // Never block startup
  }
}

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);
