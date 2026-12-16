'use strict';
// Bump the version with each release. An update waits until old windows close,
// so a running training session never mixes two versions of the app shell.
const PREFIX = 'matx-shell-';
const CACHE = PREFIX + '0.7.0';
const ROOT = new URL('./', self.location.href);
const SHELL = ['./', 'styles.css', 'theme.js', 'game.js', 'chart.js', 'pwa.js', 'app.js',
  'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable.png', 'icons/apple-touch-icon.png'];
const urls = new Set(SHELL.map(file => new URL(file, ROOT).href));
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    try {
      await cache.addAll([...urls].map(url => new Request(url, {cache: 'reload', credentials: 'same-origin'})));
    } catch (error) {
      await caches.delete(CACHE);
      throw error;
    }
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(PREFIX) && key !== CACHE) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== ROOT.origin) return;
  const isHome = request.mode === 'navigate' && (url.pathname === ROOT.pathname || url.pathname === new URL('index.html', ROOT).pathname);
  if (!isHome && !urls.has(url.href)) return;
  const key = isHome ? ROOT.href : url.href;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    return (await cache.match(key)) || fetch(request);
  })());
});
