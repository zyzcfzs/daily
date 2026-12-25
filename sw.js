/* Optional app-shell and media cache. JSON never enters this worker's cache. */
const SCOPE = self.registration.scope;
const PREFIX = 'zhaowen:' + SCOPE + ':';
const SHELL = PREFIX + 'shell-4';
const MEDIA = PREFIX + 'pictures:';
const files = ['index.html', 'style.css', 'app.js', 'landscape.js', 'data.js', 'flags.js', 'mark.svg'];
const pages = files.map((path) => new URL(path, SCOPE).href);
const calendar = [
  'https://cdn.jsdelivr.net/npm/lunar-javascript@1.7.7/lunar.min.js',
  'https://unpkg.com/lunar-javascript@1.7.7/lunar.js',
];
const pending = new Map();

function mediaName() {
  const now = new Date();
  return MEDIA + [now.getFullYear(), now.getMonth() + 1, now.getDate()].join('-');
}
async function sweep() {
  const current = mediaName();
  const keys = await caches.keys();
  return Promise.all(
    keys.filter((k) => k.startsWith(PREFIX) && k !== SHELL && k !== current).map((k) => caches.delete(k))
  );
}
self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const storage = await caches.open(SHELL);
      await storage.addAll(pages.map((u) => new Request(u, { cache: 'reload' })));
      await self.skipWaiting();
    })()
  );
});
self.addEventListener('activate', (event) => {
  event.waitUntil(Promise.all([self.clients.claim(), sweep()]));
});
self.addEventListener('message', (event) => {
  if (event.data === 'sweep') event.waitUntil(sweep());
});

async function cached(request, name, key) {
  let storage;
  try {
    storage = await caches.open(name);
    const hit = await storage.match(key);
    if (hit) return hit;
  } catch {
    return fetch(request);
  }
  const ref = name + ':' + key;
  if (pending.has(ref)) return (await pending.get(ref)).clone();
  const write = (async () => {
    const response = await fetch(request);
    if (response.ok || (name.startsWith(MEDIA) && response.type === 'opaque')) {
      try {
        await storage.put(key, response.clone());
      } catch {
        /* The browser may limit opaque storage. */
      }
    }
    return response;
  })();
  pending.set(ref, write);
  try {
    return (await write).clone();
  } finally {
    pending.delete(ref);
  }
}
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const address = req.url;
  if (pages.includes(address) || address === SCOPE || calendar.includes(address)) {
    event.respondWith(cached(req, SHELL, address === SCOPE ? pages[0] : address));
  } else if (
    req.destination === 'image' &&
    address.startsWith('https://') &&
    new URL(address).origin !== self.location.origin
  ) {
    event.respondWith(cached(req, mediaName(), address));
  }
});
