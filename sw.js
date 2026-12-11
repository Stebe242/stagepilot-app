// StagePilot Service Worker – Offline-Betrieb. Speichert nur die App-Dateien, keine Nutzerdaten.
const CACHE = 'stagepilot-1.0.87';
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
// Push-Benachrichtigungen: allgemeiner Text vom Server; der genaue Text („x“) ist mit dem Schlüssel des Betriebs verschlüsselt
// und wird hier entschlüsselt (Schlüssel nur für Meldungstexte, abgeleitet vom Betriebsschlüssel, in IndexedDB „stagepilot-pushkeys“, abgelegt von der App).
async function pushText(x) {
  try {
    if (!x || typeof x.c !== 'string' || typeof x.iv !== 'string' || typeof x.ct !== 'string') return null;
    const db = await new Promise((res, rej) => { const r = indexedDB.open('stagepilot-pushkeys', 1); r.onupgradeneeded = () => r.result.createObjectStore('k'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const key = await new Promise((res, rej) => { const q = db.transaction('k').objectStore('k').get(x.c); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); }); db.close();
    if (!key) return null;
    const k = key.raw ? await crypto.subtle.importKey('raw', key.raw, { name: 'AES-GCM' }, false, ['decrypt']) : key; // neu: Rohbytes (iPhone), alt: CryptoKey
    const u8 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u8(x.iv), additionalData: new TextEncoder().encode('push|' + x.c) }, k, u8(x.ct));
    const n = JSON.parse(new TextDecoder().decode(pt)); return n && typeof n === 'object' ? n : null;
  } catch { return null; }
}
self.addEventListener('push', e => {
  e.waitUntil((async () => {
    let d = {}; try { d = e.data ? e.data.json() : {}; } catch { /* leere Meldung */ }
    const n = await pushText(d.x), title = String((n && n.t) || d.title || 'StagePilot'), body = String((n && n.b) || d.body || ''), url0 = (n && n.u) || d.url;
    const url = typeof url0 === 'string' && /^#\/[\w/-]{0,80}$/.test(url0) ? url0 : '#/';
    try { (await self.clients.matchAll({ type: 'window' })).forEach(c => c.postMessage({ pushed: 1, title, body })); } catch { /* egal */ }
    await self.registration.showNotification(title, { body, tag: (d.tag || 'app') + (n ? ':' + url : ''), renotify: true, icon: './icon-192.png', badge: './icon-192.png', data: { url } });
  })());
});
self.addEventListener('notificationclick', e => {
  e.notification.close(); const go = (e.notification.data && e.notification.data.url) || '#/';
  // Ziel merken: iPhone/iPad liefern die Nachricht an eine ruhende App oft nicht aus und öffnen ohne „#…“.
  // Die App liest das Ziel beim Start, beim Zurückkehren und nach dem Entsperren (pushGoCheck in 41_push.js).
  e.waitUntil((async () => {
    try { await (await caches.open('pushgo:' + self.registration.scope)).put('go', new Response(JSON.stringify({ go, at: Date.now() }))); } catch { /* egal */ }
    const list = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const c = list.find(x => x.url.startsWith(self.registration.scope));
    if (c) { c.postMessage({ go }); return c.focus(); }
    return self.clients.openWindow(new URL('./' + go, self.registration.scope).href);
  })());
});
