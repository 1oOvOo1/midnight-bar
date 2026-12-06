// 深夜小酒馆 PWA service worker：缓存界面外壳，让它能"安装"并离线打开界面。
// 聊天/语音等网络请求始终走网络（不缓存）。
const CACHE = 'mb-shell-v1'
const SHELL = ['/', '/index.html', '/manifest.webmanifest', '/icon-192.png', '/icon-512.png']

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (e) => {
  const req = e.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.origin !== self.location.origin) return // 第三方(自带 key 直连 API)不碰
  if (url.pathname.startsWith('/api/')) return // 演示版代理不缓存
  // 界面资源：缓存优先，拿不到再走网络；离线导航回退到首页
  e.respondWith(
    caches.match(req).then(
      (hit) =>
        hit ||
        fetch(req)
          .then((res) => {
            const copy = res.clone()
            caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {})
            return res
          })
          .catch(() => (req.mode === 'navigate' ? caches.match('/index.html') : undefined)),
    ),
  )
})
