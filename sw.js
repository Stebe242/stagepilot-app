// StagePilot Service Worker – Offline-Betrieb. Speichert nur die App-Dateien, keine Nutzerdaten.
const CACHE = 'stagepilot-1.0.46';
const OCR_CACHE = 'stagepilot-ocr-1'; // Texterkennung: wird beim ersten Einlesen gespeichert und bleibt über Updates erhalten
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('stagepilot-') && k !== CACHE && k !== OCR_CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  const u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || u.pathname.endsWith('/version.json')) return;
  // Nur die App selbst; andere Seiten unter derselben Adresse (z. B. gast.html) laufen am Service Worker vorbei.
  const scope = new URL(self.registration.scope).pathname;
  if (r.mode === 'navigate') {
    if (u.pathname !== scope && u.pathname !== scope + 'index.html') return;
    // Online: immer die neueste Version laden (und für offline merken). Offline: gespeicherte Version.
    e.respondWith(fetch(r.url, { cache: 'no-store', credentials: 'same-origin' }).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put('./index.html', copy)); }
      return res;
    }).catch(() => caches.match('./index.html')));
    return;
  }
  if (u.pathname.includes('/ocr/')) {
    e.respondWith(caches.open(OCR_CACHE).then(c => c.match(r.url).then(m => m || fetch(r.url).then(res => { if (res.ok) c.put(r.url, res.clone()); return res; }))));
    return;
  }
  e.respondWith(caches.match(r).then(m => m || fetch(r)));
});
// Push-Benachrichtigungen (allgemeiner Text vom Server, keine Auftragsinhalte)
self.addEventListener('push', e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch { /* leere Meldung */ }
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(l => l.forEach(c => c.postMessage({ pushed: 1 }))).catch(() => {}).then(() => self.registration.showNotification(d.title || 'StagePilot', { body: d.body || '', tag: d.tag || 'app', renotify: true, icon: './icon-192.png', badge: './icon-192.png', data: { url: typeof d.url === 'string' && /^#\/[\w/-]*$/.test(d.url) ? d.url : '#/' } })));
});
self.addEventListener('notificationclick', e => {
  e.notification.close(); const go = (e.notification.data && e.notification.data.url) || '#/';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    const c = list.find(x => x.url.startsWith(self.registration.scope));
    if (c) { c.postMessage({ go }); return c.focus(); }
    return self.clients.openWindow(new URL('./' + go, self.registration.scope).href);
  }));
});
