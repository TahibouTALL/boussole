// Service worker de Boussole : rend la page utilisable sans connexion.
// - La page et ses fichiers sont mis en cache à l'installation.
// - Navigation : réseau d'abord (pour recevoir les mises à jour), cache en secours.
// - Polices Google : cache d'abord (elles ne changent pas).
// - api/chat : jamais mis en cache (l'IA a besoin du réseau ; la page bascule en mode simple).
const VERSION = '8af119d8a7d8';
const CACHE = 'boussole-' + VERSION;
const PRECACHE = ['./', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/apple-touch-icon.png'];
const NAV_TIMEOUT = 4000;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('boussole-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('message', e => { if (e.data === 'skipWaiting') self.skipWaiting(); });

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.pathname.includes('/api/')) return;
  if (req.mode === 'navigate') { e.respondWith(navigate(req)); return; }
  if (url.origin === self.location.origin) { e.respondWith(networkFirst(req)); return; }
  if (/\.(googleapis|gstatic)\.com$/.test(url.hostname)) { e.respondWith(cacheFirst(req)); return; }
});

async function navigate(req) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match('./');
  try {
    const net = fetch(req);
    const res = cached ? await Promise.race([net, new Promise(r => setTimeout(() => r(null), NAV_TIMEOUT))]) : await net;
    if (res && res.ok) { cache.put('./', res.clone()); return res; }
    if (cached) return cached;
    return res || Response.error();
  } catch (err) {
    if (cached) return cached;
    return new Response('<!doctype html><meta charset="utf-8"><title>Boussole</title><p style="font:16px system-ui;padding:24px">Hors ligne et aucune copie de Boussole en cache. Réessayez une fois connecté.</p>', { status: 503, headers: { 'content-type': 'text/html; charset=utf-8' } });
  }
}

async function networkFirst(req) {
  const cache = await caches.open(CACHE);
  try {
    const res = await fetch(req);
    if (res && res.ok) cache.put(req, res.clone());
    return res;
  } catch (err) {
    const cached = await cache.match(req);
    if (cached) return cached;
    throw err;
  }
}

async function cacheFirst(req) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(req);
  if (cached) return cached;
  const res = await fetch(req);
  if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone());
  return res;
}
