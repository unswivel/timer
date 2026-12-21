// Generated from src/integrations/sw.template.js at build time.
const PREFIX = 'timer-';
const CACHE = PREFIX + '__VERSION__';
const PRECACHE = __PRECACHE__;

self.addEventListener('install', (event) => {
	event.waitUntil(
		caches
			.open(CACHE)
			.then((cache) => cache.addAll(PRECACHE.map((url) => new Request(url, { cache: 'reload' })))),
	);
});

// No skipWaiting(): a new version takes over once all tabs are closed, so a
// running page never mixes assets from two builds.
self.addEventListener('activate', (event) => {
	event.waitUntil(
		caches
			.keys()
			.then((keys) =>
				Promise.all(
					keys.filter((key) => key.startsWith(PREFIX) && key !== CACHE).map((key) => caches.delete(key)),
				),
			)
			.then(() => self.clients.claim()),
	);
});

self.addEventListener('fetch', (event) => {
	const { request } = event;
	const url = new URL(request.url);
	if (request.method !== 'GET' || url.origin !== location.origin) return;

	// Pages are precached with a trailing slash; accept /timer as well as /timer/.
	let path = url.pathname;
	if (request.mode === 'navigate' && !path.endsWith('/')) path += '/';

	event.respondWith(
		caches
			.open(CACHE)
			.then((cache) => cache.match(path, { ignoreVary: true }))
			.then((cached) => cached ?? fetch(request)),
	);
});
