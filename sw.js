// Magda service worker: makes the app open instantly and keep working as an installed app.
// Pages are fetched from the network first, so a new index.html shows up right after you upload it.
// The cache is only the fallback when the phone is offline. Calls to the Workers are never cached.
var CACHE = 'magda-shell-v1';
var SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];

self.addEventListener('install', function(e) {
  e.waitUntil(caches.open(CACHE).then(function(c) { return c.addAll(SHELL); }).then(function() { return self.skipWaiting(); }));
});

self.addEventListener('activate', function(e) {
  e.waitUntil(
    caches.keys().then(function(keys) {
      return Promise.all(keys.filter(function(k) { return k !== CACHE; }).map(function(k) { return caches.delete(k); }));
    }).then(function() { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function(e) {
  var req = e.request;
  var url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;   // Workers, fonts: straight to the network
  e.respondWith(
    fetch(req).then(function(res) {
      if (res && res.ok) { var copy = res.clone(); caches.open(CACHE).then(function(c) { c.put(req, copy); }); }
      return res;
    }).catch(function() {
      return caches.match(req).then(function(hit) { return hit || (req.mode === 'navigate' ? caches.match('./index.html') : undefined); });
    })
  );
});
