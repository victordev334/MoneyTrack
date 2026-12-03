import { defineConfig } from 'vite'
import type { Plugin } from 'vite'
import react from '@vitejs/plugin-react'

function offlineShell(base: string): Plugin {
  return {
    name: 'moneytrack-offline-shell',
    apply: 'build',
    generateBundle(_options, bundle) {
      const assets = Object.keys(bundle).filter((file) => /\.(js|css|html|svg|png|woff2)$/.test(file))
      const atBase = (path: string) => `${base}${path.replace(/^\//, '')}`
      const precache = ['', 'index.html', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'ocr/worker.min.js', 'ocr/core.js', 'ocr/core.wasm', 'ocr/spa.traineddata.gz', ...assets].map(atBase)
      const worker = `const CACHE_NAME = 'moneytrack-static-v1';
const PRECACHE_URLS = ${JSON.stringify([...new Set(precache)])};
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  const basePath = new URL(self.registration.scope).pathname;
  if (event.request.method === 'POST' && url.pathname === basePath + 'share') {
    event.respondWith((async () => {
      const data = await event.request.formData();
      const file = data.get('receipt');
      if (file && typeof file !== 'string') {
        const db = await new Promise((resolve, reject) => { const req = indexedDB.open('moneytrack', 1); req.onupgradeneeded = () => { const d = req.result; if (!d.objectStoreNames.contains('settings')) d.createObjectStore('settings', { keyPath: 'id' }); if (!d.objectStoreNames.contains('movements')) d.createObjectStore('movements', { keyPath: 'id' }); if (!d.objectStoreNames.contains('sharedFiles')) d.createObjectStore('sharedFiles', { keyPath: 'id', autoIncrement: true }); }; req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error); });
        await new Promise((resolve, reject) => { const tx = db.transaction('sharedFiles', 'readwrite'); tx.objectStore('sharedFiles').add({ file, name: file.name, type: file.type }); tx.oncomplete = resolve; tx.onerror = () => reject(tx.error); });
      }
      return Response.redirect(basePath, 303);
    })());
    return;
  }
});
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => key.startsWith('moneytrack-static-') && key !== CACHE_NAME).map((key) => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(() => caches.match(basePath + 'index.html')));
    return;
  }
  if (PRECACHE_URLS.includes(new URL(request.url).pathname)) {
    event.respondWith(caches.match(request).then((cached) => cached || fetch(request)));
  }
});
`
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: worker })
    },
  }
}

export default defineConfig(({ command }) => {
  const base = command === 'build' ? '/MoneyTrack/' : '/'
  return {
    base,
    plugins: [react(), offlineShell(base)],
  }
})

