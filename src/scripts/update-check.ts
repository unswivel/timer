/**
 * Offers a refresh when the active service worker is from a newer build than
 * this page. The worker takes over as soon as it has downloaded, so a single
 * reload then shows the new version.
 */
const CHECK_EVERY_MS = 15 * 60 * 1000;

const version = document.querySelector<HTMLMetaElement>('meta[name="app-version"]')!.content;
const bar = document.querySelector<HTMLElement>('.update-bar')!;
const { serviceWorker } = navigator;

serviceWorker.addEventListener('message', (event) => {
	if (event.data?.type === 'version' && event.data.version !== version) bar.hidden = false;
});
// Without this, messages sent before the page finishes loading stay queued.
serviceWorker.startMessages();

const askVersion = () => serviceWorker.controller?.postMessage({ type: 'version' });

// A new worker just took over. On a first visit, or when this page is already
// the new build, the versions match and nothing is shown.
serviceWorker.addEventListener('controllerchange', askVersion);

bar.querySelector('button')!.addEventListener('click', () => location.reload());

async function check() {
	try {
		const registration = await serviceWorker.getRegistration();
		if (!registration) return;
		await registration.update();
		// While a newer worker is still downloading, the controller may be older
		// than this page. controllerchange covers that case once it is done.
		if (!registration.installing && !registration.waiting) askVersion();
	} catch {
		// Offline: try again later.
	}
}

serviceWorker.register('/sw.js').then(check);
window.addEventListener('online', check);
document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && check());
setInterval(() => document.visibilityState === 'visible' && check(), CHECK_EVERY_MS);
