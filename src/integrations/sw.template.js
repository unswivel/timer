// Generated from src/integrations/sw.template.js at build time.
const PREFIX = 'timer-';
const VERSION = '__VERSION__';
const CACHE = PREFIX + VERSION;
const PRECACHE = __PRECACHE__;

// How long a page load waits for the network before using the cached copy.
const NAVIGATION_TIMEOUT_MS = 3000;

self.addEventListener('install', (event) => {
	// Take over straight away. Otherwise a new version waits until every tab is
	// closed, and refreshing does not count.
	self.skipWaiting();
	event.waitUntil(
		caches
			.open(CACHE)
			.then((cache) => cache.addAll(PRECACHE.map((url) => new Request(url, { cache: 'reload' })))),
	);
});

// Pages compare this with their own version to offer a refresh.
self.addEventListener('message', (event) => {
	if (event.data?.type === 'version') event.source.postMessage({ type: 'version', version: VERSION });
});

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

const fromCache = async (path) => (await caches.open(CACHE)).match(path, { ignoreVary: true });

// Pages: network first, so a refresh shows the latest deploy. The cached copy
// covers being offline, a slow connection or a server error.
async function page(request) {
	// Pages are precached with a trailing slash; accept /timer as well as /timer/.
	const path = new URL(request.url).pathname.replace(/\/?$/, '/');
	const network = fetch(request);
	const timeout = new Promise((resolve) => setTimeout(resolve, NAVIGATION_TIMEOUT_MS));

	const response = await Promise.race([network, timeout]).catch(() => undefined);
	if (response && response.status < 500) return response;
	return (await fromCache(path)) ?? network;
}

// Everything else: cache first. Built asset names change with their contents.
async function asset(request) {
	return (await fromCache(new URL(request.url).pathname)) ?? fetch(request);
}

self.addEventListener('fetch', (event) => {
	const { request } = event;
	if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
	event.respondWith(request.mode === 'navigate' ? page(request) : asset(request));
});
