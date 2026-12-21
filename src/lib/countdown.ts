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

/** Starts, pauses or resumes. A finished timer starts over. */
export function toggle(timer: Countdown, now = Date.now()): Countdown {
	if (timer.status === 'running') {
		return { ...timer, status: 'paused', endsAt: null, remaining: remaining(timer, now) };
	}
	const left = timer.status === 'paused' ? timer.remaining : timer.duration;
	if (left <= 0) return timer;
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

/** Applies every finish that is due. `finished` is how many there were. */
export function advance(timer: Countdown, now = Date.now()): { timer: Countdown; finished: number } {
	if (timer.status !== 'running' || timer.endsAt === null || now < timer.endsAt) {
		return { timer, finished: 0 };
	}
	const repeat = timer.autoLap && timer.autoRestart;
	const finished = repeat ? Math.floor((now - timer.endsAt) / timer.duration) + 1 : 1;

	let laps = timer.laps;
	if (timer.autoLap) {
		const before = laps.at(-1)?.number ?? 0;
		const kept = Math.min(finished, MAX_LAPS);
		const added = Array.from({ length: kept }, (_, index) => {
			const cycle = finished - kept + index;
			return { number: before + cycle + 1, duration: timer.duration, finishedAt: timer.endsAt! + cycle * timer.duration };
		});
		laps = [...laps, ...added].slice(-MAX_LAPS);
	}

	return {
		finished,
		timer: repeat
			? { ...timer, laps, endsAt: timer.endsAt + finished * timer.duration }
			: { ...timer, laps, status: 'done', endsAt: null, remaining: 0 },
	};
}
