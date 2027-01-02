import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

const appVersion = (() => {
  const envSigning = process.env.BUILD_SIGNING_MODE;
  const envCert = process.env.BUILD_CERT_SHA256;
  try {
    const versionFile = path.resolve(__dirname, 'public/version.json');
    if (fs.existsSync(versionFile)) {
      const parsed = JSON.parse(fs.readFileSync(versionFile, 'utf-8'));
      return {
        version: String(parsed.version || '1.0.0'),
        versionCode: Number(parsed.versionCode || 10001),
        signingMode:
          envSigning === 'release' || envSigning === 'debug'
            ? envSigning
            : parsed.signingMode === 'release' || parsed.signingMode === 'debug'
              ? parsed.signingMode
              : 'unknown',
        certSha256: String(envCert || parsed.certSha256 || '')
          .replace(/[^A-Fa-f0-9]/g, '')
          .toUpperCase(),
      };
    }
  } catch {
    // Fallback to default version
  }
  return {
    version: '1.0.0',
    versionCode: 10001,
    signingMode: envSigning === 'release' || envSigning === 'debug' ? envSigning : 'unknown',
    certSha256: String(envCert || '').toUpperCase(),
  };
})();

export default defineConfig(() => {
  return {
    define: {
      __APP_VERSION__: JSON.stringify(appVersion.version),
      __APP_VERSION_CODE__: JSON.stringify(appVersion.versionCode),
      __APP_SIGNING_MODE__: JSON.stringify(appVersion.signingMode),
      __APP_CERT_SHA256__: JSON.stringify(appVersion.certSha256),
    },
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: [
          'icon.svg',
          'apple-touch-icon.png',
          'pwa-192x192.png',
          'pwa-512x512.png',
          'pwa-maskable-512x512.png',
          'version.json',
        ],
        manifest: {
          id: '/',
          name: 'Reel Quran',
          short_name: 'ReelQuran',
          description:
            'Pembuat video pendek vertikal (9:16) dari ayat Al-Qur\'an berisi teks Arab, terjemahan, suara qari, sorot kata perkiraan, dan riwayat lokal.',
          theme_color: '#042624',
          background_color: '#042624',
          display: 'standalone',
          orientation: 'portrait',
          start_url: '/',
          scope: '/',
          lang: 'id',
          icons: [
            {
              src: '/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,png,svg,jpg,jpeg,woff,woff2}'],
          globIgnores: ['assets/aistudio/Screenshot_*', 'assets/aistudio/reel-quran-*.mp4'],
          maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
          navigateFallbackDenylist: [/^\/api\//, /^\/version\.json$/],
          runtimeCaching: [
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 20,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {
                  maxEntries: 20,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/api\.alquran\.cloud\/.*/i,
              handler: 'StaleWhileRevalidate',
              options: {
                cacheName: 'alquran-api-cache',
                expiration: {
                  maxEntries: 150,
                  maxAgeSeconds: 60 * 60 * 24 * 30,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/equran\.id\/api\/.*/i,
              handler: 'StaleWhileRevalidate',
              options: {
                cacheName: 'equran-tafsir-cache',
                expiration: {
                  maxEntries: 120,
                  maxAgeSeconds: 60 * 60 * 24 * 30,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/everyayah\.com\/data\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'quran-audio-cache',
                expiration: {
                  maxEntries: 120,
                  maxAgeSeconds: 60 * 60 * 24 * 30,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: true,
          type: 'module',
        },
      }),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
      // Strips unused chat attachment screenshots/videos from dist/assets/aistudio/
      // (keeps icon-reel-quran_e8ac6831.png and keeps public/ workspace files untouched).
      {
        name: 'exclude-unused-chat-attachments',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const dir = path.resolve(__dirname, 'dist/assets/aistudio');
          if (!fs.existsSync(dir)) {
            return;
          }
          for (const entry of fs.readdirSync(dir)) {
            if (entry.startsWith('Screenshot_') || /^reel-quran-.*\.mp4$/i.test(entry)) {
              fs.rmSync(path.join(dir, entry), {force: true});
            }
          }
        },
      },
    ],
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
