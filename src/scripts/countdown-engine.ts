/**
 * Keeps the countdown running on whichever page is open: it sounds the alarm,
 * laps the stopwatch, and tells the header and timer page what changed.
 */
import { soundAlarm, unlockAlarm } from '../lib/alarm';
import { advance, initial, type Countdown } from '../lib/countdown';
import { transact } from '../lib/db';
import { initial as cleared, lapAt, type Stopwatch } from '../lib/stopwatch';

// Separate from history: the countdown is never saved as a run.
const KEY = 'countdown';
const STOPWATCH_KEY = 'stopwatch';

type Change = (timer: Countdown, watch: Stopwatch) => Countdown;
type Listener = (timer: Countdown) => void;

const listeners = new Set<Listener>();
const channel = new BroadcastChannel('unswivel-timer');

let timer: Countdown = initial;
let loaded = false;
let interval = 0;
let busy = false;

function notify() {
	for (const listener of listeners) listener(timer);
}

/**
 * Applies anything that has reached zero, then `change`, to the stored state.
 * Set `announce` to pass the stored stopwatch to this page even if unchanged.
 */
export async function apply(change?: Change, announce = false): Promise<void> {
	let finished = 0;
	let watch: Stopwatch | undefined;
	let watchChanged = false;
	let wrote = false;
	try {
		await transact([KEY, STOPWATCH_KEY], ([storedTimer, storedWatch]) => {
			const before = (storedTimer as Countdown | undefined) ?? initial;
			const result = advance(before);
			finished = result.finished;
			const original = (storedWatch as Stopwatch | undefined) ?? cleared;
			watch = result.added.reduce((current, lap) => lapAt(current, lap.finishedAt), original);
			watchChanged = watch !== original;
			timer = change ? change(result.timer, watch) : result.timer;

			const writes: [string, unknown][] = [];
			if (timer !== before) writes.push([KEY, timer]);
			if (watchChanged) writes.push([STOPWATCH_KEY, watch]);
			wrote = writes.length > 0;
			return writes;
		});
	} catch (error) {
		console.warn('Could not update the timer', error);
		return;
	}
	loaded = true;
	if (finished) soundAlarm();
	if (wrote) channel.postMessage('changed');
	if (watchChanged || announce) window.dispatchEvent(new CustomEvent('stopwatch-changed', { detail: watch }));
	schedule();
	notify();
}

async function tick() {
	if (timer.endsAt !== null && Date.now() >= timer.endsAt) {
		if (busy) return;
		busy = true;
		await apply();
		busy = false;
	} else {
		notify();
	}
}

function schedule() {
	clearInterval(interval);
	// An interval, not animation frames: those stop in a background tab.
	if (timer.status === 'running') interval = window.setInterval(tick, 200);
}

/** Calls `listener` with the countdown now and whenever it changes or ticks. */
export function subscribe(listener: Listener) {
	listeners.add(listener);
	if (loaded) listener(timer);
}

// Browsers allow sound only after a gesture, and each page needs its own.
document.addEventListener('pointerdown', () => timer.status === 'running' && unlockAlarm());

channel.addEventListener('message', () => apply(undefined, true));
window.addEventListener('pageshow', (event) => event.persisted && apply());
document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && apply());

apply();
