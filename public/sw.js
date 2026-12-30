// Giữ khung app, âm thanh và font trong máy. Bài học do lib/data.js tự giữ theo DATA_VERSION.
const SHELL = 'mc-shell-4', MEDIA = 'mc-media', EAR = 'mc-ear-1'
self.addEventListener('install', e => e.waitUntil(caches.open(SHELL).then(c => c.add('/')).then(() => self.skipWaiting())))
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => (x.startsWith('mc-shell-') && x !== SHELL) || (x.startsWith('mc-ear-') && x !== EAR)).map(x => caches.delete(x)))).then(() => self.clients.claim())))
const first = async (name, req) => {
  const c = await caches.open(name), hit = await c.match(req.url)
  if (hit) return hit
  const r = await fetch(req.url, { credentials: 'same-origin' })
  if (r.status === 200) c.put(req.url, r.clone())
  return r
}
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url)
  if (e.request.method !== 'GET' || u.origin !== location.origin) return
  if (e.request.mode === 'navigate' && !u.pathname.startsWith('/api/')) {
    e.respondWith(Promise.race([fetch(e.request), new Promise((_, no) => setTimeout(no, 4000))]).then(r => { if (r.ok && u.pathname === '/') caches.open(SHELL).then(c => c.put('/', r.clone())); return r.clone() }).catch(() => caches.match('/').then(r => r || fetch(e.request))))
  } else if (u.pathname.startsWith('/_next/static/') || u.pathname.startsWith('/fonts/')) e.respondWith(first(SHELL, e.request))
  else if (u.pathname.startsWith('/ear/')) e.respondWith(first(EAR, e.request))
  else if (u.pathname.startsWith('/audio/') || (u.pathname === '/api/tts' && !u.searchParams.get('list'))) e.respondWith(first(MEDIA, e.request))
})
