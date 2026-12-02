/*
 * Offline support: keeps the app and every ceremony file on the phone, so the
 * guide opens in the temple even without internet. Only active in the built app
 * (npm run build), never during development.
 */
const CACHE = 'vivah-guide-v1'

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.add('./')))
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  )
})

// The app sends the list of all library files so they are saved for offline use.
self.addEventListener('message', (event) => {
  if (event.data?.type !== 'cache-files') return
  event.waitUntil(
    caches.open(CACHE).then(async (cache) => {
      for (const url of event.data.urls) {
        if (await cache.match(url)) continue
        try {
          await cache.add(url)
        } catch {
          // Skip a file that fails; it will be tried again next time.
        }
      }
    }),
  )
})

// Audio/video players ask for parts of a file ("Range"); answer from the saved full file.
async function rangeResponse(request, response) {
  const match = /bytes=(\d*)-(\d*)/.exec(request.headers.get('range') || '')
  if (!match) return response
  const buffer = await response.arrayBuffer()
  const start = match[1] ? Number(match[1]) : 0
  const end = match[2] ? Math.min(Number(match[2]), buffer.byteLength - 1) : buffer.byteLength - 1
  return new Response(buffer.slice(start, end + 1), {
    status: 206,
    headers: {
      'Content-Type': response.headers.get('Content-Type') || 'application/octet-stream',
      'Content-Range': `bytes ${start}-${end}/${buffer.byteLength}`,
      'Content-Length': String(end - start + 1),
      'Accept-Ranges': 'bytes',
    },
  })
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== self.location.origin) return

  // Pages: try the internet first (to get updates), fall back to the saved copy.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone()
          caches.open(CACHE).then((cache) => cache.put('./', copy))
          return response
        })
        .catch(() => caches.match('./')),
    )
    return
  }

  // Files (scripts, styles, mantras, audio, video): use the saved copy first.
  event.respondWith(
    caches.match(url.pathname, { ignoreSearch: true }).then((cached) => {
      if (cached) return request.headers.has('range') ? rangeResponse(request, cached) : cached
      return fetch(request).then((response) => {
        if (response.status === 200 && !request.headers.has('range')) {
          const copy = response.clone()
          caches.open(CACHE).then((cache) => cache.put(url.pathname, copy))
        }
        return response
      })
    }),
  )
})
