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

const UNDO_MS = 8000;
const undoBar = find<HTMLElement>('.undo-bar');
const undoButton = find<HTMLButtonElement>('.undo-button');
const toggleLabel = find('.control-toggle .control-label');
/** The state that the last reset discarded, while it can still be restored. */
let discarded: Stopwatch | null = null;
let undoTimeout = 0;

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
	toggleLabel.textContent = running ? 'Pause' : idle ? 'Start' : 'Resume';
	toggleButton.dataset.tooltip = running ? 'Pause timing' : idle ? 'Start timing' : 'Resume timing';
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

function dismissUndo() {
	clearTimeout(undoTimeout);
	discarded = null;
	undoBar.hidden = true;
}

function expireUndo() {
	// Do not remove the button from under a keyboard user.
	if (undoButton.matches(':focus-visible')) undoTimeout = window.setTimeout(expireUndo, UNDO_MS);
	else dismissUndo();
}

function reset() {
	const fromKeyboard = resetButton.matches(':focus-visible');
	dismissUndo();
	discarded = watch;
	undoBar.hidden = false;
	undoTimeout = window.setTimeout(expireUndo, UNDO_MS);
	update(initial);
	if (fromKeyboard) undoButton.focus();
}

toggleButton.addEventListener('click', () => {
	// Starting again replaces the old run, so it can no longer be restored.
	dismissUndo();
	update(toggle(watch));
});
lapButton.addEventListener('click', () => update(lap(watch)));
resetButton.addEventListener('click', reset);
undoButton.addEventListener('click', () => {
	if (!discarded) return;
	// Restoring a running stopwatch keeps it running, as if never reset.
	update(discarded);
	dismissUndo();
	toggleButton.focus({ preventScroll: true });
});

// Restore before enabling input, so a tap cannot overwrite saved state.
async function restore() {
	try {
		watch = (await get<Stopwatch>(KEY)) ?? initial;
	} catch (error) {
		console.warn('Could not load stopwatch', error);
	}
	// Another tab may have started a new run, which Undo must not overwrite.
	if (watch.startedAt !== null || watch.accumulated > 0) dismissUndo();
	render();
	toggleButton.disabled = false;
}

restore();

// Pick up changes made elsewhere when returning via back/forward or another tab.
window.addEventListener('pageshow', (event) => event.persisted && restore());
document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && restore());
