// Rede primeiro (até 2,5 s), cache como reserva: abre sem internet. Mude CACHE a cada versão.
const CACHE = 'reconstrucao-1.8.0';
const ARQUIVOS = ['./', './index.html', './manifest.json', './css/estilo.css', './fontes/figtree-latin-wght-normal.woff2', './icones/icone-192.png', './icones/icone-512.png', ...['conta', 'base', 'cofre', 'nuvem', 'elo', 'banco', 'cartao', 'diag', 'cats', 'empresa', 'entrada', 'app', 'inicio'].map(x => `./js/${x}.js`)];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARQUIVOS.map(u => new Request(u, { cache: 'no-cache' })))).then(() => self.skipWaiting())));
// o endereço é dividido com outros apps: só apaga caches deste
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('reconstrucao-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE), rede = fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; }); rede.catch(() => { });
    try { return await Promise.race([rede, new Promise((_, x) => setTimeout(() => x(new Error('lento')), 2500))]); }
    catch { const g = await c.match(e.request, { ignoreSearch: true }); if (g) return g; try { return await rede; } catch { return (e.request.mode === 'navigate' && await c.match('./index.html')) || Response.error(); } }
  })());
});
