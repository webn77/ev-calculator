/* EV 손익 계산기 — 최소 Service Worker (EV-011)
 * 전략:
 *  - 내비게이션(HTML): network-first → 오프라인 시 캐시된 index.html로 폴백(SPA).
 *  - 동일 출처 정적 자산(해시된 JS/CSS/이미지): cache-first(불변).
 *  - 교차 출처(Supabase API 등): 캐싱하지 않고 네트워크로 통과.
 */
const CACHE = 'ev-calc-v1'
const APP_SHELL = ['/', '/index.html', '/manifest.webmanifest', '/icon-192.png', '/icon-512.png']

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(APP_SHELL)).then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return

  const url = new URL(request.url)
  // 교차 출처(Supabase 등)는 그대로 네트워크 통과.
  if (url.origin !== self.location.origin) return

  // 내비게이션: network-first → 캐시 index.html 폴백.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(() => caches.match('/index.html').then((r) => r || fetch(request))),
    )
    return
  }

  // 동일 출처 정적 자산: cache-first.
  event.respondWith(
    caches.match(request).then(
      (cached) =>
        cached ||
        fetch(request).then((res) => {
          const copy = res.clone()
          caches.open(CACHE).then((cache) => cache.put(request, copy))
          return res
        }),
    ),
  )
})
