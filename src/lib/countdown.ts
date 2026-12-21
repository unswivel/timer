/**
 * Countdown timer state. As with the stopwatch, time comes from wall-clock
 * timestamps, so a reload or a backgrounded tab does not lose any: advance()
 * catches up on whatever finished in the meantime.
 */
export interface CountdownLap {
	number: number;
	duration: number;
	/** Epoch ms when the countdown reached zero. */
	finishedAt: number;
}

export interface Countdown {
	/** The length being counted down, in ms. */
	duration: number;
	/** Epoch ms when it reaches zero, or null while not running. */
	endsAt: number | null;
	/** Time left while not running. */
	remaining: number;
	status: 'ready' | 'running' | 'paused' | 'done';
	/** Record a lap each time zero is reached. */
	autoLap: boolean;
	/** Start again after an auto-lap. Has no effect without autoLap. */
	autoRestart: boolean;
	/** Time the countdown from the start of the stopwatch's current lap. */
	syncLap?: boolean;
	/** Newest last, limited to MAX_LAPS. */
	laps: CountdownLap[];
}

export const MAX_LAPS = 50;
const DEFAULT_DURATION = 5 * 60_000;

export const initial: Countdown = {
	duration: DEFAULT_DURATION,
	endsAt: null,
	remaining: DEFAULT_DURATION,
	status: 'ready',
	autoLap: false,
	autoRestart: false,
	laps: [],
};

export const remaining = (timer: Countdown, now = Date.now()) =>
	timer.endsAt === null ? timer.remaining : Math.max(0, timer.endsAt - now);

export const setDuration = (timer: Countdown, duration: number): Countdown => ({
	...timer,
	duration,
	remaining: duration,
	status: 'ready',
});

/**
 * Time left if counting had begun `lapElapsed` ago. Past the full duration, it
 * aims for the next multiple of it, keeping in step with the lap's start.
 */
const inStep = (timer: Countdown, lapElapsed: number) => timer.duration - (lapElapsed % timer.duration);

/** Re-times a running countdown from the start of the stopwatch's lap. */
export function align(timer: Countdown, lapElapsed: number | undefined, now = Date.now()): Countdown {
	if (timer.status !== 'running' || lapElapsed === undefined) return timer;
	return { ...timer, endsAt: now + inStep(timer, lapElapsed) };
}

/**
 * Starts, pauses or resumes. A finished timer starts over. `lapElapsed` is the
 * time into the running stopwatch's lap, used for a synced start.
 */
export function toggle(timer: Countdown, now = Date.now(), lapElapsed?: number): Countdown {
	if (timer.status === 'running') {
		return { ...timer, status: 'paused', endsAt: null, remaining: remaining(timer, now) };
	}
	let left = timer.status === 'paused' ? timer.remaining : timer.duration;
	if (left <= 0) return timer;
	// Resuming continues where it left off.
	if (timer.status !== 'paused' && timer.syncLap && lapElapsed !== undefined) left = inStep(timer, lapElapsed);
	return { ...timer, status: 'running', endsAt: now + left, remaining: left };
}

/** Back to the full duration, keeping the settings and clearing laps. */
export const reset = (timer: Countdown): Countdown => ({
	...timer,
	status: 'ready',
	endsAt: null,
	remaining: timer.duration,
	laps: [],
});

/**
 * Applies every finish that is due. `finished` is how many there were, and
 * `added` the laps recorded for them.
 */
export function advance(timer: Countdown, now = Date.now()): { timer: Countdown; finished: number; added: CountdownLap[] } {
	if (timer.status !== 'running' || timer.endsAt === null || now < timer.endsAt) {
		return { timer, finished: 0, added: [] };
	}
	const repeat = timer.autoLap && timer.autoRestart;
	const finished = repeat ? Math.floor((now - timer.endsAt) / timer.duration) + 1 : 1;

	let added: CountdownLap[] = [];
	if (timer.autoLap) {
		const before = timer.laps.at(-1)?.number ?? 0;
		const kept = Math.min(finished, MAX_LAPS);
		added = Array.from({ length: kept }, (_, index) => {
			const cycle = finished - kept + index;
			return { number: before + cycle + 1, duration: timer.duration, finishedAt: timer.endsAt! + cycle * timer.duration };
		});
	}
	const laps = [...timer.laps, ...added].slice(-MAX_LAPS);

	return {
		finished,
		added,
		timer: repeat
			? { ...timer, laps, endsAt: timer.endsAt + finished * timer.duration }
			: { ...timer, laps, status: 'done', endsAt: null, remaining: 0 },
	};
}

/** Hides a finished countdown, keeping its laps. */
export const dismiss = (timer: Countdown): Countdown =>
	timer.status === 'done' ? { ...timer, status: 'ready', remaining: timer.duration } : timer;
