// Funciona sin conexión. Si cambiás archivos, subí el número de VERSION.
const VERSION = 'mi-entrenamiento-v2';
const ARCHIVOS = ["./", "index.html", "estilos.css", "fotos.js", "datos.js", "db.js", "app.js", "manifest.json", "iconos/icono-192.png", "iconos/icono-512.png"];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(ARCHIVOS.map(a => new Request(a, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('mi-entrenamiento-') && n !== VERSION).map(n => caches.delete(n))))));
self.addEventListener('fetch', e => {
  if (e.request.method === 'GET') e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request)));
});
