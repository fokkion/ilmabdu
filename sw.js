/* «Книги» без интернета. Есть сеть — берём свежую страницу, нет — сохранённую. Записи сюда не попадают.
   На этом же адресе живут другие приложения: трогаем только свои копии */
const CACHE = 'knigi-1';
const FILES = ['./', './manifest.json', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(all => Promise.all(all.filter(k => k.startsWith('knigi-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  if (e.request.mode === 'navigate') {
    const saved = () => caches.match('./', { cacheName: CACHE });
    /* Сеть еле дышит — через 4 секунды открываем сохранённое */
    const fresh = fetch(e.request, { cache: 'no-cache' }).then(async answer => {
      if (!answer.ok) return (await saved()) || answer;
      (await caches.open(CACHE)).put('./', answer.clone());
      return answer;
    });
    const slow = new Promise(yes => setTimeout(yes, 4000)).then(saved).then(hit => hit || fresh);
    e.respondWith(Promise.race([fresh, slow]).catch(saved));
    e.waitUntil(fresh.catch(() => {}));
    return;
  }
  e.respondWith(caches.match(e.request, { cacheName: CACHE }).then(hit => hit || fetch(e.request)));
});
