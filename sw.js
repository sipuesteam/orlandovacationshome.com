/* OrlandoVacationsHome.com service worker — NETWORK-FIRST app shell.
 *
 * Why network-first: a stale-while-revalidate shell once served new HTML
 * with old cached CSS on another site and broke the mobile layout. Here,
 * HTML/CSS/JS always come from the network when online; the cache is only
 * an offline fallback. Cache-first is used ONLY for immutable images/icons.
 * Bump CACHE_VERSION on every deploy that changes cached assets.
 */
'use strict';
var CACHE_VERSION = 'ovh-v10-2026-12-18';
var SHELL_CACHE = CACHE_VERSION + '-shell';
var IMAGE_CACHE = CACHE_VERSION + '-images';
var OFFLINE_URL = 'offline.html';
/* owner.html is deliberately NOT precached: private owner checklist, network-only. */
var PRECACHE = [
  './', 'index.html', 'areas.html', 'articles.html', 'guides.html', 'calculators.html', 'faq.html', 'about.html', 'disclosure.html', 'privacy.html', 'es.html', 'pt.html', 'pt/areas.html', 'pt/guias.html', 'pt/perguntas-frequentes.html', 'pt/calculadoras.html', 'accessibility.html', 'terms.html', 'planner.html', 'planner-print.html', 'offline.html', 'areas/kissimmee.html', 'areas/davenport.html', 'areas/championsgate.html', 'areas/lake-buena-vista.html', 'areas/winter-garden.html', 'areas/clermont.html', 'areas/lake-nona.html', 'areas/international-drive.html', 'articles/vacation-home-fees-explained.html', 'articles/pool-heat-decision-guide.html', 'articles/disney-vs-universal-base-camp.html', 'articles/multi-generational-orlando-trip.html', 'articles/grocery-arrival-day-playbook.html', 'articles/hurricane-season-booking-flexibility.html', 'assets/styles.css', 'assets/theme.js', 'assets/app.js', '/assets/chat-widget.js?v=1', 'assets/links.js', 'manifest.webmanifest', 'favicon.svg', 'icon-192.png', 'icon-512.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(SHELL_CACHE)
      .then(function (cache) { return cache.addAll(PRECACHE); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (key) {
        if (key !== SHELL_CACHE && key !== IMAGE_CACHE) return caches.delete(key);
        return null;
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('message', function (event) {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

function isImage(url) {
  return /\.(png|jpg|jpeg|gif|webp|svg|ico)$/i.test(url.pathname);
}

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return; /* affiliate/partner links: network only */

  if (isImage(url)) {
    /* Cache-first ONLY for immutable images/icons. */
    event.respondWith(
      caches.open(IMAGE_CACHE).then(function (cache) {
        return cache.match(req).then(function (hit) {
          if (hit) return hit;
          return fetch(req).then(function (res) {
            if (res.ok) cache.put(req, res.clone());
            return res;
          });
        });
      })
    );
    return;
  }

  /* NETWORK-FIRST for HTML/CSS/JS and everything else same-origin.
     Never stale-while-revalidate for the app shell. */
  event.respondWith(
    fetch(req).then(function (res) {
      if (res.ok) {
        var copy = res.clone();
        caches.open(SHELL_CACHE).then(function (cache) { cache.put(req, copy); });
      }
      return res;
    }).catch(function () {
      return caches.match(req).then(function (hit) {
        if (hit) return hit;
        if (req.mode === 'navigate') return caches.match(OFFLINE_URL);
        return new Response('', { status: 504, statusText: 'Offline' });
      });
    })
  );
});
