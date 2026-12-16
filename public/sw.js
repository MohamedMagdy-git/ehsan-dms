// Service Worker for Ehsan PWA (منظومة إحسان)
// Network-First for HTML navigations (prevents stale HTML/CSS mismatch) and Cache-First for
// immutable content-hashed /_next/static/ assets, with explicit user-triggered SKIP_WAITING.

const CACHE_SUFFIX = '-v7';
const STATIC_CACHE = `ehsan-static${CACHE_SUFFIX}`;
const PAGES_CACHE = `ehsan-pages${CACHE_SUFFIX}`;
const NEXT_ASSETS_CACHE = `ehsan-next-assets${CACHE_SUFFIX}`;

const ACTIVE_CACHES = new Set([STATIC_CACHE, PAGES_CACHE, NEXT_ASSETS_CACHE]);

// Precache only immutable shell metadata/icons (never stale HTML snapshots during deploy)
const PRECACHE_ASSETS = [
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

// Do NOT call self.skipWaiting() automatically here; wait for explicit SKIP_WAITING message
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then(async (cache) => {
      await Promise.allSettled(
        PRECACHE_ASSETS.map(async (assetUrl) => {
          const response = await fetch(assetUrl, { cache: 'reload' });
          if (response && response.ok) {
            await cache.put(assetUrl, response);
          }
        })
      );
    })
  );
});

// Clean up all outdated caches completely on activate so old HTML/CSS references never linger
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => !ACTIVE_CACHES.has(key))
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

function isHtmlRequest(request) {
  if (request.mode === 'navigate') return true;
  const accept = request.headers.get('accept') || '';
  return accept.includes('text/html');
}

function isRscRequest(request, url) {
  return request.headers.get('rsc') === '1' || url.searchParams.has('_rsc');
}

function isValidAssetResponse(request, response) {
  if (!response || response.status !== 200 || response.type !== 'basic') {
    return false;
  }
  const contentType = (response.headers.get('content-type') || '').toLowerCase();
  const pathname = new URL(request.url).pathname;

  // Never cache an HTML 404/fallback document under a CSS/JS/font asset URL
  if (/\.(css|js|mjs|woff2?|png|jpe?g|svg|webp|ico)$/i.test(pathname) && contentType.includes('text/html')) {
    return false;
  }
  return true;
}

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

  // 1. HTML Navigation requests: Strict Network-First (no-store) with offline-only cache fallback
  if (isHtmlRequest(request)) {
    event.respondWith(
      fetch(request, { cache: 'no-store' })
        .then((response) => {
          const contentType = (response.headers.get('content-type') || '').toLowerCase();
          if (response && response.ok && response.type === 'basic' && contentType.includes('text/html')) {
            const copy = response.clone();
            caches.open(PAGES_CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(async () => {
          const pagesCache = await caches.open(PAGES_CACHE);
          const exactMatch = await pagesCache.match(request);
          if (exactMatch) return exactMatch;

          const pathMatch = await pagesCache.match(url.pathname, { ignoreSearch: true });
          if (pathMatch) return pathMatch;

          if (url.pathname.startsWith('/researcher')) {
            const researcherShell = await pagesCache.match('/researcher', { ignoreSearch: true });
            if (researcherShell) return researcherShell;
          }

          const rootShell = await pagesCache.match('/', { ignoreSearch: true });
          if (rootShell) return rootShell;

          return new Response(OFFLINE_FALLBACK_HTML, {
            status: 200,
            headers: { 'Content-Type': 'text/html; charset=utf-8' },
          });
        })
    );
    return;
  }

  // 1b. Next.js internal RSC / _rsc navigation & prefetch payloads: Network-First with offline fallback
  if (isRscRequest(request, url)) {
    const rscFallbackKey = `${url.origin}${url.pathname}?__rsc_fallback=1`;
    event.respondWith(
      fetch(request)
        .then((response) => {
          const contentType = (response.headers.get('content-type') || '').toLowerCase();
          if (response && response.ok && response.type === 'basic' && !contentType.includes('text/html')) {
            const copyExact = response.clone();
            const copyFallback = response.clone();
            caches.open(PAGES_CACHE).then((cache) => {
              cache.put(request, copyExact);
              cache.put(rscFallbackKey, copyFallback);
            });
          }
          return response;
        })
        .catch(async () => {
          const pagesCache = await caches.open(PAGES_CACHE);
          const exactMatch = await pagesCache.match(request);
          if (exactMatch) return exactMatch;

          const fallbackMatch = await pagesCache.match(rscFallbackKey);
          if (fallbackMatch) return fallbackMatch;

          return new Response('', { status: 504, statusText: 'Offline' });
        })
    );
    return;
  }

  // 2. Next.js build chunks & CSS (/_next/static/): Cache-First (content-hashed immutable assets)
  if (url.pathname.startsWith('/_next/static/')) {
    event.respondWith(
      caches.open(NEXT_ASSETS_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        if (cached && isValidAssetResponse(request, cached)) {
          return cached;
        }

        try {
          const response = await fetch(request);
          if (isValidAssetResponse(request, response)) {
            cache.put(request, response.clone()).catch(() => {});
            return response;
          }
          // Do not pass through 5xx or captive-portal HTML if a valid cached copy exists
          const fallbackCached = await caches.match(request);
          if (fallbackCached && isValidAssetResponse(request, fallbackCached)) {
            return fallbackCached;
          }
          return response;
        } catch {
          const fallbackCached = await caches.match(request);
          if (fallbackCached && isValidAssetResponse(request, fallbackCached)) {
            return fallbackCached;
          }
          return new Response('', { status: 504, statusText: 'Offline' });
        }
      })
    );
    return;
  }

  // 3. Manifest: Stale-While-Revalidate
  if (url.pathname === '/manifest.webmanifest') {
    event.respondWith(
      caches.match(request).then((cached) => {
        const networkPromise = fetch(request)
          .then((response) => {
            if (response && response.ok) {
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

  // 4. Immutable icons, fonts, and media assets: Cache-First with valid-MIME caching
  const isStaticIconOrMedia =
    url.pathname === '/api/pwa-icon' ||
    url.pathname === '/apple-icon' ||
    url.pathname === '/icon' ||
    /\.(woff2?|png|jpe?g|svg|webp|ico)$/i.test(url.pathname);

  if (isStaticIconOrMedia) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((response) => {
          if (isValidAssetResponse(request, response)) {
            const copy = response.clone();
            caches.open(STATIC_CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        });
      })
    );
    return;
  }

  // 5. Default: Network-First with cache fallback
  event.respondWith(
    fetch(request).catch(() => caches.match(request))
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});
