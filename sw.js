const CACHE_NAME = 'willows-forest-v2.5';

const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './styles.css',
  './manifest.json',
  './js/audio.js',
  './js/magic.js',
  './js/scenes.js',
  './js/game.js',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/icons/apple-touch-icon.png',
  './assets/bg/bg-gate.jpg',
  './assets/bg/bg-glade.jpg',
  './assets/bg/bg-hollow.jpg',
  './assets/bg/bg-bridge.jpg',
  './assets/bg/bg-owl-tree.jpg',
  './assets/bg/bg-cauldron.jpg',
  './assets/sprites/witch.png',
  './assets/sprites/wooden-gate.png',
  './assets/sprites/red-mailbox.png',
  './assets/sprites/stone-lantern.png',
  './assets/sprites/watering-can.png',
  './assets/sprites/blue-mushroom.png',
  './assets/sprites/red-toadstool.png',
  './assets/sprites/green-frog.png',
  './assets/sprites/acorn-basket.png',
  './assets/sprites/sleepy-bear.png',
  './assets/sprites/red-apple.png',
  './assets/sprites/shy-fox.png',
  './assets/sprites/honey-jar.png',
  './assets/sprites/golden-key.png',
  './assets/sprites/barn-owl.png',
  './assets/sprites/witch-cauldron.png',
  './assets/sprites/firefly-lantern.png',
  './assets/sprites/wooden-boat.png',
  './assets/sprites/blue-butterfly.png',
  './assets/sprites/star-flower.png',
  './assets/sprites/spellbook.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS_TO_CACHE))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((response) => {
        if (!response || response.status !== 200 || response.type !== 'basic') {
          return response;
        }
        const clone = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        return response;
      });
    })
  );
});
