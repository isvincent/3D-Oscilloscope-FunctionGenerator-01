/* 3D 波形實驗室 Service Worker
   修改任何網站檔案後，請把 VERSION 加 1，使用者才會收到新版本。 */
const VERSION = 'v1';
const CACHE = `wavelab-${VERSION}`;

// 離線所需的全部檔案（相對於 sw.js 所在位置，GitHub Pages 子路徑也能用）
const SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './assets/css/style.css',
  './assets/js/vendor.min.js',
  './assets/js/lessons.js',
  './assets/js/app.js',
  './assets/js/pwa.js',
  './assets/images/favicon.svg',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/icons/icon-maskable-512.png',
  './assets/icons/apple-touch-icon.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))));
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith('wavelab-') && k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

// 頁面按下「更新」後才切換到新版本，避免上課途中畫面被重新載入
self.addEventListener('message', e => {
  if (e.data === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  // 開啟頁面：先連網取得最新版，離線時改用快取
  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      try {
        const res = await fetch(req);
        const c = await caches.open(CACHE);
        c.put('./index.html', res.clone());
        return res;
      } catch {
        return (await caches.match('./index.html')) || (await caches.match('./')) || Response.error();
      }
    })());
    return;
  }

  // 其他檔案：先用快取（快），同時在背景更新
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const hit = await c.match(req, { ignoreSearch: true });
    const net = fetch(req).then(res => {
      if (res.ok && res.type === 'basic') c.put(req, res.clone());
      return res;
    }).catch(() => null);
    if (hit) { e.waitUntil(net); return hit; }
    return (await net) || Response.error();
  })());
});
