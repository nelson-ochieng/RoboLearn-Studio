const CACHE = 'robo-shell-v1'
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE)
    const root = await fetch('/', {cache: 'reload'})
    if (!root.ok) throw new Error('Application shell is unavailable')
    const html = await root.clone().text()
    await cache.put('/', root)
    const assets = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map(match => match[1])
    if (!assets.length) throw new Error('Build the application before installing offline mode')
    await cache.addAll([...new Set([...assets, '/icon.svg', '/manifest.webmanifest'])])
    await self.skipWaiting()
  })())
})
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()))
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url)
  if (url.origin !== self.location.origin || event.request.method !== 'GET' || url.pathname.startsWith('/api/')) return
  if (event.request.mode !== 'navigate' && !url.pathname.startsWith('/assets/')) return
  event.respondWith((async () => {
    const cache = await caches.open(CACHE)
    try {
      const response = await fetch(event.request)
      if (response.ok) await cache.put(event.request.mode === 'navigate' ? '/' : event.request, response.clone())
      return response
    } catch {
      return (await cache.match(event.request.mode === 'navigate' ? '/' : event.request)) || Response.error()
    }
  })())
})
