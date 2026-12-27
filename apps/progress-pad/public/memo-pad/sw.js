// MemoPad service worker: keeps the app shell available offline. Audio and data come from Supabase and the IndexedDB cache.
const C = 'memopad-v7';
const HOME = '/memo-pad';
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll([HOME, ...['lame.js', 'logo.png', 'icon-192.png', 'favicon-64.png'].map(f => `${HOME}/${f}`)])).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  // audio (the launch tracks and beats ship with the site): let the browser fetch it directly. iPhones play media
  // badly through a service worker, especially the byte-range requests used for seeking (27 Dec 2026)
  if (e.request.headers.has('range') || e.request.destination === 'audio' || /\.(mp3|m4a|aac|wav|ogg)$/i.test(u.pathname)) return;
  // sign-in pages always come from the network, and are never kept as the offline copy of MemoPad
  if (e.request.mode === 'navigate' && /^\/memo-pad\/(signin|signup|forgot-password|reset-password|auth\/|flags)/.test(u.pathname)) return;
  if (e.request.mode === 'navigate') { const key = ['listen', 'create', 'mix', 'reader'].map(p => `${HOME}/${p}`).includes(u.pathname) ? u.pathname : HOME; e.respondWith(fetch(e.request).then(r => { if (r.ok) { const cl = r.clone(); caches.open(C).then(c => c.put(key, cl)); } return r; }).catch(() => caches.match(key))); return; }
  e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(r => { if (r.ok && /\/(_next\/static|lame|logo|icon|favicon)/.test(u.pathname)) { const cl = r.clone(); caches.open(C).then(c => c.put(e.request, cl)); } return r; })));
});
