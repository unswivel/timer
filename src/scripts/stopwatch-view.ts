import { get, set } from '../lib/db';
import { elapsed, format, initial, lap, toggle, type Stopwatch } from '../lib/stopwatch';

const KEY = 'stopwatch';
const find = <T extends Element>(selector: string) => document.querySelector<T>(selector)!;

const root = find<HTMLElement>('.stopwatch');
const main = find('.dial-main');
const fraction = find('.dial-fraction');
const list = find('.lap-list');
const toggleButton = find<HTMLButtonElement>('.control-toggle');
const resetButton = find<HTMLButtonElement>('.control-reset');
const lapButton = find<HTMLButtonElement>('.control-lap');

let watch: Stopwatch = initial;
let frame = 0;

function renderTime() {
	const time = format(elapsed(watch));
	main.textContent = time.main;
	fraction.textContent = time.fraction;
	if (watch.startedAt !== null) frame = requestAnimationFrame(renderTime);
}

function renderLaps() {
	const rows = watch.laps.map((total, index) => {
		const row = document.createElement('li');
		row.className = 'lap';
		const split = format(total - (watch.laps[index - 1] ?? 0));
		const sum = format(total);
		for (const text of [`# ${index + 1}`, `${split.main}.${split.fraction}`, `${sum.main}.${sum.fraction}`]) {
			row.append(Object.assign(document.createElement('span'), { textContent: text }));
		}
		return row;
	});
	list.replaceChildren(...rows.reverse());
}

function render() {
	const running = watch.startedAt !== null;
	const idle = !running && watch.accumulated === 0;

	root.dataset.status = running ? 'running' : idle ? 'idle' : 'paused';
	toggleButton.setAttribute('aria-label', running ? 'Pause' : 'Start');
	resetButton.disabled = idle;
	lapButton.disabled = !running;

	cancelAnimationFrame(frame);
	renderTime();
	renderLaps();
}

function update(next: Stopwatch) {
	watch = next;
	render();
	set(KEY, watch).catch((error) => console.warn('Could not save stopwatch', error));
}

toggleButton.addEventListener('click', () => update(toggle(watch)));
lapButton.addEventListener('click', () => update(lap(watch)));
resetButton.addEventListener('click', () => update(initial));

// Restore before enabling input, so a tap cannot overwrite saved state.
async function restore() {
	try {
		watch = (await get<Stopwatch>(KEY)) ?? initial;
	} catch (error) {
		console.warn('Could not load stopwatch', error);
	}
	render();
	toggleButton.disabled = false;
}

restore();

// Pick up changes made elsewhere when returning via back/forward or another tab.
window.addEventListener('pageshow', (event) => event.persisted && restore());
document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && restore());
