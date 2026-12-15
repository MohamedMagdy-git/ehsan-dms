// Service Worker for Ehsan Researcher PWA (منظومة إحسان)
// Offline-First caching for /researcher shell, static JS/CSS bundles, and local WOFF2 fonts.

const CACHE_SUFFIX = '-v4';
const STATIC_CACHE = `ehsan-static${CACHE_SUFFIX}`;
const PAGES_CACHE = `ehsan-pages${CACHE_SUFFIX}`;

const PRECACHE_ASSETS = [
  '/researcher',
  '/manifest.webmanifest',
  '/icon.svg?v=2',
  '/api/pwa-icon?size=192&purpose=any&v=3',
  '/api/pwa-icon?size=512&purpose=any&v=3',
  '/api/pwa-icon?size=192&purpose=maskable&v=3',
  '/api/pwa-icon?size=512&purpose=maskable&v=3',
];

const OFFLINE_FALLBACK_HTML = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
  <meta name="theme-color" content="#005756" />
  <title>منظومة إحسان</title>
  <style>
    body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#F8FAFC;color:#0F172A;font-family:system-ui,-apple-system,sans-serif;padding:20px;box-sizing:border-box}
    .card{max-width:340px;width:100%;background:#fff;border:1px solid #E2E8F0;border-radius:16px;padding:24px;text-align:center;box-shadow:0 1px 2px rgba(15,23,42,.05)}
    h1{margin:0 0 8px;font-size:15px;font-weight:700}
    p{margin:0 0 16px;font-size:12px;color:#64748B;line-height:1.6}
    button{width:100%;height:40px;border:0;border-radius:12px;background:#005756;color:#fff;font-size:13px;font-weight:600;cursor:pointer}
  </style>
</head>
<body>
  <div class="card">
    <h1>لا يوجد اتصال بالإنترنت حالياً</h1>
    <p>تأكد من اتصالك بالشبكة ثم أعد المحاولة.</p>
    <button onclick="window.location.reload()">إعادة المحاولة</button>
  </div>
</body>
</html>`;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then(async (cache) => {
      await Promise.allSettled(
        PRECACHE_ASSETS.map(async (assetUrl) => {
          const response = await fetch(assetUrl, { cache: 'reload' });
          if (response && response.ok) {
            const targetCache =
              assetUrl === '/researcher' ? await caches.open(PAGES_CACHE) : cache;
            await targetCache.put(assetUrl, response);
          }
        })
      );
    })
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== STATIC_CACHE && key !== PAGES_CACHE)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  if (request.method !== 'GET' || url.origin !== self.location.origin) {
    return;
  }

  // Never cache operational API endpoints (except immutable PWA icons)
  if (url.pathname.startsWith('/api/') && url.pathname !== '/api/pwa-icon') {
    return;
  }

  // 1. Navigation requests: Network-First with offline fallback to cached /researcher shell
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.status === 200) {
            const copy = response.clone();
            caches.open(PAGES_CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(async () => {
          const exactMatch = await caches.match(request);
          if (exactMatch) return exactMatch;

          if (url.pathname.startsWith('/researcher')) {
            const researcherShell = await caches.match('/researcher');
            if (researcherShell) return researcherShell;
          }

          const rootShell = await caches.match('/');
          if (rootShell) return rootShell;

          return new Response(OFFLINE_FALLBACK_HTML, {
            status: 200,
            headers: { 'Content-Type': 'text/html; charset=utf-8' },
          });
        })
    );
    return;
  }

  // 2. Manifest: Stale-While-Revalidate
  if (url.pathname === '/manifest.webmanifest') {
    event.respondWith(
      caches.match(request).then((cached) => {
        const networkPromise = fetch(request)
          .then((response) => {
            if (response && response.status === 200) {
              caches.open(STATIC_CACHE).then((cache) => cache.put(request, response.clone()));
            }
            return response;
          })
          .catch(() => cached);
        return cached || networkPromise;
      })
    );
    return;
  }

  // 3. Static bundles, local WOFF2 fonts, and icons: Cache-First for instant 100% offline load
  const isImmutableStatic =
    url.pathname.startsWith('/_next/static/') ||
    url.pathname === '/api/pwa-icon' ||
    url.pathname === '/apple-icon' ||
    url.pathname === '/icon' ||
    /\.(woff2?|css|js|png|jpe?g|svg|webp|ico)$/i.test(url.pathname);

  if (isImmutableStatic) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((response) => {
          if (response && response.status === 200) {
            const copy = response.clone();
            caches.open(STATIC_CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        });
      })
    );
    return;
  }

  // 4. Default: Network-First with cache fallback
  event.respondWith(
    fetch(request).catch(() => caches.match(request))
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});
