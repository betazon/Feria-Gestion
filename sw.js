// Sin internet: usa lo guardado; con internet, actualiza la copia en segundo plano.
const CACHE = 'feria-v2';
const ARCHIVOS = ['./','index.html','app.js','interfaz.js','foto.jpg','manifest.json','lib/dexie.min.js','lib/chart.umd.js'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE)
  .then(c => Promise.allSettled(ARCHIVOS.map(a => c.add(a)))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.location.origin)) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const guardado = await c.match(e.request);
    const red = fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; }).catch(() => guardado);
    return guardado || red;
  }));
});
