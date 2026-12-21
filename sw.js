/* Rest'eco : service worker. Il met l'appli en cache pour qu'elle marche hors connexion.
 * Tous les chemins sont relatifs : cela fonctionne aussi dans un sous-dossier (GitHub Pages).
 * Change le numéro de version quand tu modifies un fichier de l'appli.
 * Les photos ne sont pas téléchargées à l'avance : elles sont gardées au fur et à mesure
 * qu'elles s'affichent, dans un cache séparé et limité.
 */
var CACHE = 'resteco-v2';
var PHOTO_CACHE = 'resteco-photos-v1';
var PHOTO_MAX = 160;
var ASSETS = [
  './',
  'index.html',
  'manifest.json',
  'css/styles.css',
  'js/ingredients.js',
  'js/recipes.js',
  'js/matching.js',
  'js/gamification.js',
  'js/share.js',
  'js/demo.js',
  'js/app.js',
  'js/icons.js',
  'js/photos.js',
  'images/credits.json',
  'icons/logo.svg',
  'icons/icon.svg',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png'
];
var FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) { return cache.addAll(ASSETS); }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE && k !== PHOTO_CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);

  // Polices Google : on garde une copie dès qu'elles ont été chargées une fois
  if (FONT_HOSTS.indexOf(url.hostname) !== -1) {
    event.respondWith(
      caches.open(CACHE).then(function (cache) {
        return cache.match(req).then(function (hit) {
          var net = fetch(req).then(function (res) {
            if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone());
            return res;
          }).catch(function () { return hit || Response.error(); });
          return hit || net;
        });
      })
    );
    return;
  }

  if (url.origin !== self.location.origin) return;

  // Photos : cache d'abord, ajout au cache à la première consultation
  if (/\/images\/(recipes|ingredients)\//.test(url.pathname)) {
    event.respondWith(
      caches.open(PHOTO_CACHE).then(function (cache) {
        return cache.match(req).then(function (hit) {
          if (hit) return hit;
          return fetch(req).then(function (res) {
            if (res && res.ok) { cache.put(req, res.clone()).then(function () { trimPhotos(cache); }); }
            return res;
          });
        });
      })
    );
    return;
  }

  // Pages (ex. ?recette=id) : réseau d'abord, sinon la page en cache
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE).then(function (cache) { cache.put('index.html', copy); });
        }
        return res;
      }).catch(function () {
        return caches.match('index.html').then(function (hit) { return hit || caches.match('./'); }).then(function (r) { return r || Response.error(); });
      })
    );
    return;
  }

  // Fichiers de l'appli : cache d'abord, mise à jour en arrière-plan
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then(function (hit) {
      var net = fetch(req).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE).then(function (cache) { cache.put(req, copy); });
        }
        return res;
      }).catch(function () { return hit || Response.error(); });
      return hit || net;
    })
  );
});

/** Garde au plus PHOTO_MAX photos : les plus anciennes sont retirées. */
function trimPhotos(cache) {
  cache.keys().then(function (keys) {
    if (keys.length <= PHOTO_MAX) return;
    keys.slice(0, keys.length - PHOTO_MAX).forEach(function (k) { cache.delete(k); });
  });
}
